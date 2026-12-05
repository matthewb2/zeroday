package com.zerodaynet.backend.service;

import com.zerodaynet.backend.dto.CommentCreateRequest;
import com.zerodaynet.backend.dto.CommentResponse;
import com.zerodaynet.backend.dto.CommentUpdateRequest;
import com.zerodaynet.backend.entity.CommentEntity;
import com.zerodaynet.backend.entity.UserEntity;
import com.zerodaynet.backend.entity.VulnerabilityPatternEntity;
import com.zerodaynet.backend.repository.CommentRepository;
import com.zerodaynet.backend.repository.VulnerabilityPatternRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class CommentService {

    private final CommentRepository commentRepository;
    private final VulnerabilityPatternRepository patternRepository;
    private final ApiAuthService apiAuthService;

    public CommentService(CommentRepository commentRepository,
                          VulnerabilityPatternRepository patternRepository,
                          ApiAuthService apiAuthService) {
        this.commentRepository = commentRepository;
        this.patternRepository = patternRepository;
        this.apiAuthService = apiAuthService;
    }

    public List<CommentResponse> listBySlug(String slug) {
        requirePattern(slug);
        return commentRepository.findByPatternSlugOrderByCreatedAtUtcAscIdAsc(slug)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CommentResponse create(String slug, CommentCreateRequest request, UserEntity author) {
        VulnerabilityPatternEntity pattern = requirePattern(slug);
        CommentEntity comment = new CommentEntity();
        comment.setPattern(pattern);
        comment.setAuthor(author);
        comment.setContent(request.content().trim());
        return toResponse(commentRepository.save(comment));
    }

    @Transactional
    public CommentResponse update(String slug, Long commentId, CommentUpdateRequest request, UserEntity actor) {
        requirePattern(slug);
        CommentEntity comment = commentRepository.findByIdAndPatternSlug(commentId, slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "댓글을 찾을 수 없습니다."));
        apiAuthService.requireOwnerOrAdmin(actor, comment.getAuthor());
        comment.setContent(request.content().trim());
        return toResponse(commentRepository.save(comment));
    }

    @Transactional
    public void delete(String slug, Long commentId, UserEntity actor) {
        requirePattern(slug);
        CommentEntity comment = commentRepository.findByIdAndPatternSlug(commentId, slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "댓글을 찾을 수 없습니다."));
        apiAuthService.requireOwnerOrAdmin(actor, comment.getAuthor());
        commentRepository.delete(comment);
    }

    private VulnerabilityPatternEntity requirePattern(String slug) {
        return patternRepository.findBySlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pattern not found: " + slug));
    }

    private CommentResponse toResponse(CommentEntity c) {
        return new CommentResponse(
                c.getId(),
                c.getContent(),
                c.getAuthor() != null ? c.getAuthor().getId() : null,
                c.getAuthor() != null ? c.getAuthor().getName() : null,
                c.getCreatedAtUtc(),
                c.getUpdatedAtUtc()
        );
    }
}
