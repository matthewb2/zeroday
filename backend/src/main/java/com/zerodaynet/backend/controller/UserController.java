package com.zerodaynet.backend.controller;

import com.zerodaynet.backend.dto.UserListResponse;
import com.zerodaynet.backend.dto.UserLoginRequest;
import com.zerodaynet.backend.dto.UserLoginResponse;
import com.zerodaynet.backend.dto.UserOAuthLoginRequest;
import com.zerodaynet.backend.dto.UserOAuthLoginResponse;
import com.zerodaynet.backend.dto.UserOAuthSignupRequest;
import com.zerodaynet.backend.dto.UserSignupRequest;
import com.zerodaynet.backend.dto.UserSignupResponse;
import com.zerodaynet.backend.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Tag(name = "Users", description = "회원 API")
@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping({"", "/"})
    public ResponseEntity<UserSignupResponse> signup(@Valid @RequestBody UserSignupRequest request) {
        UserSignupResponse response = userService.signup(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/signup/oauth")
    public ResponseEntity<UserSignupResponse> signupOAuth(@Valid @RequestBody UserOAuthSignupRequest request) {
        UserSignupResponse response = userService.signupOAuth(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public UserLoginResponse login(
            @RequestParam(required = false, defaultValue = "1d") String expiresIn,
            @Valid @RequestBody UserLoginRequest request
    ) {
        return userService.login(request, expiresIn);
    }

    @PostMapping("/login/with")
    public UserOAuthLoginResponse loginWith(@Valid @RequestBody UserOAuthLoginRequest request) {
        return userService.loginWith(request);
    }

    @GetMapping("/email")
    public Map<String, Object> checkEmail(@RequestParam String email) {
        userService.checkEmail(email);
        return Map.of("ok", 1);
    }

    @GetMapping("/name")
    public Map<String, Object> checkName(
            @RequestParam String name,
            @RequestParam(required = false) String email
    ) {
        userService.checkName(name);
        return Map.of("ok", 1);
    }

    @GetMapping({"", "/"})
    public UserListResponse listUsers(
            @RequestParam(name = "_id", required = false) Long id,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String address,
            @RequestParam(required = false) String custom,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) String sort
    ) {
        return userService.listUsers(id, email, name, phone, type, address, custom, page, limit, sort);
    }
}