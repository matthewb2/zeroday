package com.zerodaynet.backend.controller;

import com.zerodaynet.backend.dto.UserListResponse;
import com.zerodaynet.backend.dto.UserLoginRequest;
import com.zerodaynet.backend.dto.UserLoginResponse;
import com.zerodaynet.backend.dto.UserSignupRequest;
import com.zerodaynet.backend.dto.UserSignupResponse;
import com.zerodaynet.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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

    @PostMapping("/login")
    public UserLoginResponse login(
            @RequestParam(required = false, defaultValue = "1d") String expiresIn,
            @Valid @RequestBody UserLoginRequest request
    ) {
        return userService.login(request, expiresIn);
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