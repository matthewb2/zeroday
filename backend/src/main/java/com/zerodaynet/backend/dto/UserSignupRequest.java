package com.zerodaynet.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record UserSignupRequest(
        @NotBlank(message = "이메일은 필수입니다.")
        @Email(message = "이메일 형식에 맞지 않습니다.")
        String email,

        @NotBlank(message = "비밀번호는 필수입니다.")
        @Size(min = 8, message = "비밀번호는 8자 이상이어야 합니다.")
        String password,

        @NotBlank(message = "이름은 필수입니다.")
        String name,

        String phone,
        String address,

        @NotBlank(message = "회원 구분은 필수입니다.")
        @Pattern(regexp = "^(user|seller)$", message = "회원 구분은 user 또는 seller여야 합니다.")
        String type,

        String image,
        Map<String, Object> extra
) {
}