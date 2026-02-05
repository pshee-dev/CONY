package com.cony.manage.domain.gifticon.controller;

import com.cony.manage.domain.gifticon.dto.GifticonListResponseDto;
import com.cony.manage.domain.gifticon.dto.TransferOwnershipRequestDto;
import com.cony.manage.domain.gifticon.enums.GifticonStatus;
import com.cony.manage.domain.gifticon.service.BrandService;
import com.cony.manage.domain.gifticon.service.GifticonService;
import com.cony.manage.global.interceptor.InternalApiInterceptor;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = GifticonController.class, excludeFilters = {
                @ComponentScan.Filter(type = FilterType.ASSIGNABLE_TYPE, classes = InternalApiInterceptor.class)
})
@AutoConfigureMockMvc(addFilters = false)
@MockBean(org.springframework.data.jpa.mapping.JpaMetamodelMappingContext.class)
class GifticonControllerTest {

        @Autowired
        private MockMvc mockMvc;

        @MockBean
        private GifticonService gifticonService;

        @MockBean
        private BrandService brandService;

        @Autowired
        private ObjectMapper objectMapper;

        @Test
        @DisplayName("판매 중인 기프티콘 목록 조회 성공")
        @WithMockUser(username = "1", roles = "USER")
        void getMySellingGifticons_success() throws Exception {
                // given
                GifticonListResponseDto dto = GifticonListResponseDto.builder()
                                .gifticonId(1L)
                                .productName("Test Product")
                                .brandName("Test Brand")
                                .build();
                Page<GifticonListResponseDto> page = new PageImpl<>(List.of(dto));

                given(gifticonService.getMySellingGifticons(any(Long.class), any(Pageable.class)))
                                .willReturn(page);

                // when & then
                mockMvc.perform(get("/v1/gifticons/my/selling")
                                .param("page", "0")
                                .param("size", "20")
                                .contentType(MediaType.APPLICATION_JSON)
                                .with(csrf()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.success").value(true))
                                .andExpect(jsonPath("$.data.content[0].gifticonId").value(1L))
                                .andExpect(jsonPath("$.data.content[0].name").value("Test Product"));
        }

        @Test
        @DisplayName("기프티콘 상태 변경 (내부 API) 성공")
        void updateGifticonStatus_success() throws Exception {
                // given
                Long gifticonId = 1L;
                GifticonStatus status = GifticonStatus.ON_SALE;

                doNothing().when(gifticonService).updateGifticonStatus(gifticonId, status);

                // when & then
                mockMvc.perform(put("/v1/gifticons/{gifticonId}/status", gifticonId)
                                .param("status", status.name())
                                .contentType(MediaType.APPLICATION_JSON)
                                .with(csrf()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.success").value(true));

                verify(gifticonService).updateGifticonStatus(gifticonId, status);
        }

        @Test
        @DisplayName("기프티콘 소유권 이전 (내부 API) 성공")
        void transferGifticonOwnership_success() throws Exception {
                // given
                Long gifticonId = 1L;
                Long newUserId = 2L;
                TransferOwnershipRequestDto request = new TransferOwnershipRequestDto(newUserId);

                doNothing().when(gifticonService).transferGifticonOwnership(gifticonId, newUserId);

                // when & then
                mockMvc.perform(put("/v1/gifticons/{gifticonId}/transfer", gifticonId)
                                .content(objectMapper.writeValueAsString(request))
                                .contentType(MediaType.APPLICATION_JSON)
                                .with(csrf()))
                                .andExpect(status().isOk())
                                .andExpect(jsonPath("$.success").value(true));

                verify(gifticonService).transferGifticonOwnership(gifticonId, newUserId);
        }
}
