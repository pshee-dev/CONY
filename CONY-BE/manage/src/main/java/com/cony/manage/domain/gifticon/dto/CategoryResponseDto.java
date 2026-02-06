package com.cony.manage.domain.gifticon.dto;

import com.cony.manage.domain.gifticon.entity.Category;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class CategoryResponseDto {
    private Integer id;
    private String name;
    private String iconUrl;
    private Integer displayOrder;

    public static CategoryResponseDto from(Category category) {
        return CategoryResponseDto.builder()
                .id(category.getId())
                .name(category.getName())
                .iconUrl(category.getIconUrl())
                .displayOrder(category.getDisplayOrder())
                .build();
    }
}
