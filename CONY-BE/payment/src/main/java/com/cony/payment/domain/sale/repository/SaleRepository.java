package com.cony.payment.domain.sale.repository;

import com.cony.payment.domain.sale.entity.Sale;
import com.cony.payment.domain.sale.enums.SaleStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface SaleRepository extends JpaRepository<Sale, Long>, JpaSpecificationExecutor<Sale> {

       /**
        * 비관적 락을 사용한 Sale 조회 (동시 구매 방지)
        */
       @Lock(LockModeType.PESSIMISTIC_WRITE)
       @Query("SELECT s FROM Sale s WHERE s.id = :id")
       Optional<Sale> findByIdWithLock(@Param("id") Long id);

       /**
        * 판매 상태별 목록 조회 (최신순)
        */
       Page<Sale> findByStatusOrderByCreatedAtDesc(SaleStatus status, Pageable pageable);

       /**
        * 판매자별 판매글 목록 조회 (최신순)
        */
       Page<Sale> findBySellerIdOrderByCreatedAtDesc(Long sellerId, Pageable pageable);

       /**
        * 판매자별 + 상태별 판매글 목록 조회 (최신순)
        */
       Page<Sale> findBySellerIdAndStatusOrderByCreatedAtDesc(Long sellerId, SaleStatus status, Pageable pageable);

       /**
        * 판매자별 + 상태별 + 유효기간 미만료 판매글 목록 조회 (최신순)
        */
       @Query("SELECT s FROM Sale s WHERE s.sellerId = :sellerId AND s.status = :status AND s.expiryDate >= :today ORDER BY s.createdAt DESC")
       Page<Sale> findBySellerIdAndStatusAndNotExpired(
               @Param("sellerId") Long sellerId,
               @Param("status") SaleStatus status,
               @Param("today") LocalDate today,
               Pageable pageable);

       /**
        * 판매자별 + 상태별 판매글 개수 조회
        */
       long countBySellerIdAndStatus(Long sellerId, SaleStatus status);

       /**
        * 기프티콘 ID로 활성 판매글 존재 여부 확인 (중복 등록 방지)
        * - SOLD_OUT 상태는 제외하여 재판매 허용
        */
       boolean existsByGifticonIdAndStatusNot(Long gifticonId, SaleStatus status);

       /**
        * 기프티콘 ID로 판매글 조회
        */
       Optional<Sale> findByGifticonId(Long gifticonId);

       /**
        * 비관적 락을 사용한 기프티콘 ID로 Sale 조회 (동시성 방지)
        */
       @Lock(LockModeType.PESSIMISTIC_WRITE)
       @Query("SELECT s FROM Sale s WHERE s.gifticonId = :gifticonId")
       Optional<Sale> findByGifticonIdWithLock(@Param("gifticonId") Long gifticonId);

       /**
        * 판매 예정일이 도래한 PENDING Sale 목록 조회
        * - 자동판매 날짜가 오늘 이전이거나 오늘인 PENDING 상태 Sale
        */
       @Query("SELECT s FROM Sale s WHERE s.status = :status " +
                     "AND s.scheduledSaleDate IS NOT NULL " +
                     "AND s.scheduledSaleDate <= :today")
       List<Sale> findPendingSalesReadyToStart(
                     @Param("status") SaleStatus status,
                     @Param("today") LocalDate today);

       /**
        * 브랜드 ID 목록으로 판매중인 상품 조회
        */
       List<Sale> findByBrandIdInAndStatus(Set<Integer> brandIds, SaleStatus status);

       /**
        * 유효기간이 만료된 판매중/판매대기 상품 조회
        */
       @Query("SELECT s FROM Sale s WHERE s.expiryDate < :today AND s.status IN :statuses")
       List<Sale> findExpiredSales(@Param("today") LocalDate today, @Param("statuses") List<SaleStatus> statuses);
}