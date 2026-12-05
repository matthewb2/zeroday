package com.zerodaynet.backend.controller;

import com.zerodaynet.backend.dto.CommentCreateRequest;
import com.zerodaynet.backend.dto.CommentResponse;
import com.zerodaynet.backend.dto.CommentUpdateRequest;
import com.zerodaynet.backend.entity.UserEntity;
import com.zerodaynet.backend.service.ApiAuthService;
import com.zerodaynet.backend.service.CommentService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Comments", description = "취약점 패턴 댓글 API")
@RestController
@RequestMapping("/api/v1/patterns/{slug}/comments")
public class CommentController {

    private final CommentService commentService;
    private final ApiAuthService apiAuthService;

    public CommentController(CommentService commentService, ApiAuthService apiAuthService) {
        this.commentService = commentService;
        this.apiAuthService = apiAuthService;
    }

    @GetMapping
    public List<CommentResponse> list(@PathVariable String slug) {
        return commentService.listBySlug(slug);
    }

    @PostMapping
    public ResponseEntity<CommentResponse> create(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String slug,
            @Valid @RequestBody CommentCreateRequest request
    ) {
        UserEntity actor = apiAuthService.requireUser(authorization);
        CommentResponse created = commentService.create(slug, request, actor);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{commentId}")
    public CommentResponse update(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String slug,
            @PathVariable Long commentId,
            @Valid @RequestBody CommentUpdateRequest request
    ) {
        UserEntity actor = apiAuthService.requireUser(authorization);
        return commentService.update(slug, commentId, request, actor);
    }

    @DeleteMapping("/{commentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String slug,
            @PathVariable Long commentId
    ) {
        UserEntity actor = apiAuthService.requireUser(authorization);
        commentService.delete(slug, commentId, actor);
    }
}
