package com.zerodaynet.backend.repository;

import com.zerodaynet.backend.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long>, JpaSpecificationExecutor<UserEntity> {
    boolean existsByEmail(String email);
    boolean existsByName(String name);
    Optional<UserEntity> findByEmail(String email);

    @Query(value = "SELECT * FROM users WHERE extra->>'providerAccountId' = :providerAccountId LIMIT 1", nativeQuery = true)
    Optional<UserEntity> findByProviderAccountId(@Param("providerAccountId") String providerAccountId);
}