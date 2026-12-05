package com.zerodaynet.backend.repository;

import com.zerodaynet.backend.entity.CommentEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CommentRepository extends JpaRepository<CommentEntity, Long> {
    List<CommentEntity> findByPatternSlugOrderByCreatedAtUtcAscIdAsc(String slug);
    Optional<CommentEntity> findByIdAndPatternSlug(Long id, String slug);
}
