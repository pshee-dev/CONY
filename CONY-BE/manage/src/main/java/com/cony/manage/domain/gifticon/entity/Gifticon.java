package com.cony.manage.domain.gifticon.entity;

import com.cony.manage.domain.gifticon.enums.GifticonStatus;
import com.cony.manage.domain.gifticon.enums.GifticonType;
import com.cony.manage.domain.room.entity.Room;
import com.cony.manage.domain.user.entity.User;
import com.cony.manage.global.error.CustomException;
import com.cony.manage.global.error.ErrorCode;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.Formula;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Table(name = "GIFTICON")
public class Gifticon {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "gifticon_id")
    private Long id;

    private String productName;
    private String brandName;
    private LocalDate expiryDate;

    @Enumerated(EnumType.STRING)
    private GifticonType gifticonType;

    private Integer originalPrice;
    private Integer currentBalance;

    private String barcodeNumber;
    @Enumerated(EnumType.STRING)
    private GifticonStatus status;
    @ColumnDefault("false")
    private boolean isDeleted;

    // === 자동판매 설정 === //
    private LocalDate scheduledSaleDate; // 판매 예정일 (null이면 자동판매 OFF)

    private Integer plannedSalePrice; // 판매 예정 금액

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id")
    private Room room;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "brand_id", nullable = false)
    private Brand brand;

    // 정렬을 위한 가상 컬럼 (DB에 생성되지 않음, 조회용)
    // status가 'USED'면 1, 아니면 0을 반환
    // 0(미사용,사용중) -> 1(사용완료) 순서로 정렬됨
    @Formula("(CASE WHEN status = 'USED' THEN 1 ELSE 0 END)")
    private int statusOrder;

    // === 비지니스 로직 === //
    public void updateInformation(Brand brand, Category category, String productName, LocalDate expiryDate,
            Integer originalPrice) {
        this.brand = brand;
        this.category = category;
        this.productName = productName;
        this.expiryDate = expiryDate;
        this.originalPrice = originalPrice;
        this.currentBalance = originalPrice;
    }

    /**
     * 비즈니스 로직: 바코드 번호 업데이트
     * 
     * @param barcodeNumber 바코드 번호
     */
    public void updateBarcodeNumber(String barcodeNumber) {
        if (barcodeNumber != null && !barcodeNumber.trim().isEmpty()) {
            this.barcodeNumber = barcodeNumber.trim();
        }
    }

    /**
     * 비즈니스 로직: 기프티콘이 속한 방 변경
     * 
     * @param room 변경할 방
     */
    public void updateRoom(Room room) {
        this.room = room;
    }

    /**
     * 비지니스 로직(삭제)
     */
    public void delete() {
        this.barcodeNumber = "deleted:" + UUID.randomUUID();
        this.scheduledSaleDate = null;
        this.isDeleted = true;
    }

    /**
     * 비지니스 로직: 기프티콘 사용(금액 차감)
     * 
     * @param amount 사용 금액
     */
    public void use(Integer amount) {
        if (this.status == GifticonStatus.USED) {
            throw new CustomException(ErrorCode.ALREADY_USED_GIFTICON);
        }

        if (this.currentBalance < amount) {
            throw new CustomException(ErrorCode.INVALID_INPUT_VALUE);
        }

        this.currentBalance -= amount;

        if (this.currentBalance.equals(0)) {
            this.status = GifticonStatus.USED;
        } else {
            this.status = GifticonStatus.IN_USE;
        }
    }

    /**
     * 비지니스 로직: 기프티콘 사용 취소(잔액 복구)
     * 
     * @param amount 취소 금액
     */
    public void cancelUse(Integer amount) {
        this.currentBalance += amount;

        if (this.currentBalance > this.originalPrice) {
            this.currentBalance = this.originalPrice;
        }

        if (this.currentBalance.equals(this.originalPrice)) {
            this.status = GifticonStatus.NOT_USED;
        } else if (this.status == GifticonStatus.USED && this.currentBalance > 0) {
            this.status = GifticonStatus.IN_USE;
        }
    }

    /**
     * 비지니스 로직: 사용 금액 수적에 따른 잔액 조정
     * 
     * @param oldAmount 기존 사용 금액
     * @param newAmount 새로 수정할 사용 금액
     */
    public void updateUsageAmount(Integer oldAmount, Integer newAmount) {
        int diff = oldAmount - newAmount;

        if (this.currentBalance + diff < 0) {
            throw new CustomException(ErrorCode.INVALID_INPUT_VALUE);
        }

        this.currentBalance += diff;

        if (this.currentBalance > this.originalPrice) {
            this.currentBalance = this.originalPrice;
        }

        if (this.currentBalance.equals(0)) {
            this.status = GifticonStatus.USED;
        } else if (this.currentBalance.equals(this.originalPrice)) {
            this.status = GifticonStatus.NOT_USED;
        } else {
            this.status = GifticonStatus.IN_USE;
        }
    }

    /**
     * 비즈니스 로직: 자동판매 설정 업데이트
     * 
     * @param scheduledDate 판매 예정일 (null이면 자동판매 OFF)
     * @param salePrice     판매 예정 금액
     */
    public void updateAutoSaleSetting(LocalDate scheduledDate, Integer salePrice) {
        this.scheduledSaleDate = scheduledDate;
        this.plannedSalePrice = salePrice;
    }

    /**
     * 비즈니스 로직: 자동판매 설정 초기화 (판매 완료 후)
     */
    public void clearAutoSaleSetting() {
        this.scheduledSaleDate = null;
        this.plannedSalePrice = null;
    }

    /**
     * 비즈니스 로직: 기프티콘 상태 변경
     * 외부(Payment 서버)에서의 요청이나 내부 로직에 의해 기프티콘의 상태를 변경합니다.
     * 
     * @param status 변경할 새로운 상태 (예: ON_SALE, NOT_USED 등)
     */
    public void changeStatus(GifticonStatus status) {
        this.status = status;
    }

    /**
     * 비즈니스 로직: 기프티콘 소유권 이전
     * 기프티콘이 판매되어 구매자에게 소유권이 넘어갈 때 호출됩니다.
     * 소유자(User)와 보관 장소(Room)을 변경하고, 상태를 '미사용(NOT_USED)'으로 초기화합니다.
     * 또한, 기존의 자동 판매 설정은 소유자가 바뀌었으므로 초기화합니다.
     * 
     * @param newUser 새로운 소유자 (구매자)
     * @param newRoom 새로운 소유자의 기본 보관함 (Room)
     */
    public void transferOwnership(User newUser, Room newRoom) {
        this.user = newUser;
        this.room = newRoom;
        this.status = GifticonStatus.NOT_USED; // 소유권 이전 시 상태는 항상 초기화(미사용)

        // 주의: 소유권 이전 시 자동판매 설정, 기존 사용 이력 등은 어떻게 처리할지 정책 필요
        // 기획상: 판매 시에는 "새 제품"처럼 취급하므로 자동판매 설정은 초기화.
        this.clearAutoSaleSetting();
        // 잔액 등은 그대로 유지 (잔액권 판매일 수 있으므로)
    }
}
