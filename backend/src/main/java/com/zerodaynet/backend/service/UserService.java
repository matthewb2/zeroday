package com.zerodaynet.backend.service;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import com.zerodaynet.backend.dto.*;
import com.zerodaynet.backend.entity.UserEntity;
import com.zerodaynet.backend.exception.DuplicateResourceException;
import com.zerodaynet.backend.repository.UserRepository;
import jakarta.persistence.criteria.*;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class UserService {

    private static final DateTimeFormatter RESPONSE_DT = DateTimeFormatter.ofPattern("yyyy.MM.dd HH:mm:ss");

    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final TokenService tokenService;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository userRepository, ObjectMapper objectMapper, TokenService tokenService) {
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.tokenService = tokenService;
    }

    @Transactional
    public UserSignupResponse signup(UserSignupRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new DuplicateResourceException("이미 등록된 리소스입니다.");
        }

        UserEntity user = new UserEntity();
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setName(request.name());
        user.setPhone(request.phone());
        user.setAddress(request.address());
        user.setType(request.type());
        user.setLoginType("email");
        user.setImage(request.image());
        user.setExtra(request.extra());

        UserEntity saved = userRepository.save(user);

        UserSignupItemResponse item = new UserSignupItemResponse(
                saved.getEmail(),
                saved.getName(),
                saved.getType(),
                saved.getPhone(),
                saved.getAddress(),
                saved.getId(),
                saved.getCreatedAt().format(RESPONSE_DT),
                saved.getUpdatedAt().format(RESPONSE_DT)
        );

        return new UserSignupResponse(1, item);
    }

    @Transactional
    public UserSignupResponse signupOAuth(UserOAuthSignupRequest request) {
        String type = request.type() == null ? "" : request.type().trim();
        if (!type.equals("user") && !type.equals("seller")) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "회원 구분은 user 또는 seller여야 합니다.");
        }

        String providerAccountId = null;
        if (request.extra() != null && request.extra().get("providerAccountId") != null) {
            providerAccountId = String.valueOf(request.extra().get("providerAccountId")).trim();
        }
        if (!hasText(providerAccountId)) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "extra.providerAccountId는 필수입니다.");
        }

        if (userRepository.findByProviderAccountId(providerAccountId).isPresent()) {
            throw new DuplicateResourceException("이미 등록된 리소스입니다.");
        }
        if (hasText(request.email()) && userRepository.existsByEmail(request.email().trim())) {
            throw new DuplicateResourceException("이미 등록된 리소스입니다.");
        }

        UserEntity user = new UserEntity();
        user.setEmail(hasText(request.email()) ? request.email().trim() : null);
        user.setPassword(null);
        user.setName(hasText(request.name()) ? request.name().trim() : null);
        user.setPhone(null);
        user.setAddress(null);
        user.setType(type);
        user.setLoginType(hasText(request.loginType()) ? request.loginType().trim() : "google");
        user.setImage(hasText(request.image()) ? request.image().trim() : null);
        user.setExtra(request.extra());

        UserEntity saved = userRepository.save(user);

        UserSignupItemResponse item = new UserSignupItemResponse(
                saved.getEmail(),
                saved.getName(),
                saved.getType(),
                saved.getPhone(),
                saved.getAddress(),
                saved.getId(),
                saved.getCreatedAt().format(RESPONSE_DT),
                saved.getUpdatedAt().format(RESPONSE_DT)
        );

        return new UserSignupResponse(1, item);
    }

    @Transactional(readOnly = true)
    public void checkEmail(String email) {
        if (hasText(email) && userRepository.existsByEmail(email.trim())) {
            throw new DuplicateResourceException("이미 등록된 리소스입니다.");
        }
    }

    @Transactional(readOnly = true)
    public void checkName(String name) {
        if (hasText(name) && userRepository.existsByName(name.trim())) {
            throw new DuplicateResourceException("이미 등록된 리소스입니다.");
        }
    }

    @Transactional(readOnly = true)
    public UserLoginResponse login(UserLoginRequest request, String expiresIn) {
        UserEntity user = userRepository.findByEmail(request.email())
                .filter(u -> passwordEncoder.matches(request.password(), u.getPassword()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "아이디와 패스워드를 확인하시기 바랍니다."));

        TokenResponse token = tokenService.issueTokens(user, expiresIn);

        UserLoginItemResponse item = new UserLoginItemResponse(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getType(),
                "email",
                user.getPhone(),
                user.getAddress(),
                user.getCreatedAt() != null ? user.getCreatedAt().format(RESPONSE_DT) : null,
                user.getUpdatedAt() != null ? user.getUpdatedAt().format(RESPONSE_DT) : null,
                0,
                token
        );

        return new UserLoginResponse(1, item);
    }

    @Transactional(readOnly = true)
    public UserOAuthLoginResponse loginWith(UserOAuthLoginRequest request) {
        String providerAccountId = request.providerAccountId() == null ? "" : request.providerAccountId().trim();
        UserEntity user = userRepository.findByProviderAccountId(providerAccountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "지정한 회원을 찾을 수 없습니다."));

        TokenResponse token = tokenService.issueTokens(user, "1d");
        String loginType = hasText(user.getLoginType()) ? user.getLoginType() : resolveOAuthLoginType(user.getExtra());

        return new UserOAuthLoginResponse(
                user.getId(),
                user.getType(),
                loginType,
                user.getName(),
                user.getEmail(),
                user.getImage(),
                user.getExtra(),
                user.getCreatedAt() != null ? user.getCreatedAt().format(RESPONSE_DT) : null,
                user.getUpdatedAt() != null ? user.getUpdatedAt().format(RESPONSE_DT) : null,
                0,
                token
        );
    }

    @Transactional(readOnly = true)
    public UserListResponse listUsers(
            Long id,
            String email,
            String name,
            String phone,
            String type,
            String address,
            String custom,
            Integer page,
            Integer limit,
            String sort
    ) {
        int pageNum = (page == null || page < 1) ? 1 : page;
        int limitNum = (limit == null || limit < 1) ? 10 : limit;

        Sort sortObj = parseSort(sort);
        Pageable pageable = PageRequest.of(pageNum - 1, limitNum, sortObj);
        Specification<UserEntity> spec = buildSpec(id, email, name, phone, type, address, custom);

        Page<UserEntity> result = userRepository.findAll(spec, pageable);

        List<UserListItemResponse> items = result.getContent().stream()
                .map(this::toListItem)
                .toList();

        PaginationResponse pagination = new PaginationResponse(
                pageNum,
                limitNum,
                result.getTotalElements(),
                result.getTotalPages()
        );

        return new UserListResponse(1, items, pagination);
    }

    private UserListItemResponse toListItem(UserEntity u) {
        return new UserListItemResponse(
                u.getId(),
                u.getEmail(),
                u.getName(),
                u.getType(),
                u.getPhone(),
                u.getAddress(),
                u.getImage(),
                u.getExtra(),
                u.getCreatedAt() != null ? u.getCreatedAt().format(RESPONSE_DT) : null,
                u.getUpdatedAt() != null ? u.getUpdatedAt().format(RESPONSE_DT) : null
        );
    }

    private Specification<UserEntity> buildSpec(
            Long id, String email, String name, String phone, String type, String address, String custom
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (id != null) predicates.add(cb.equal(root.get("id"), id));
            if (hasText(email)) predicates.add(cb.equal(root.get("email"), email.trim()));
            if (hasText(name)) predicates.add(cb.equal(root.get("name"), name.trim()));
            if (hasText(phone)) predicates.add(cb.equal(root.get("phone"), phone.trim()));
            if (hasText(type)) predicates.add(cb.equal(root.get("type"), type.trim()));
            if (hasText(address)) predicates.add(cb.like(root.get("address"), "%" + address.trim() + "%"));

            if (hasText(custom)) {
                applyCustomPredicates(custom.trim(), root, cb, predicates);
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private void applyCustomPredicates(String custom, Root<UserEntity> root, CriteriaBuilder cb, List<Predicate> predicates) {
        try {
            Map<String, Object> conditions = parseJsonMap(custom);
            for (Map.Entry<String, Object> entry : conditions.entrySet()) {
                String key = entry.getKey();
                Object value = entry.getValue();
                applyCustomCondition(key, value, root, cb, predicates);
            }
        } catch (Exception ignored) {
            // 잘못된 custom 조건은 무시
        }
    }

    @SuppressWarnings("unchecked")
    private void applyCustomCondition(String key, Object value, Root<UserEntity> root, CriteriaBuilder cb, List<Predicate> predicates) {
        if (key == null || key.isBlank()) return;

        if (value instanceof Map<?, ?> mapValue) {
            Map<String, Object> ops = (Map<String, Object>) mapValue;
            for (Map.Entry<String, Object> op : ops.entrySet()) {
                String operator = op.getKey();
                Object operand = op.getValue();
                Expression<String> expr = resolveStringExpression(key, root, cb);
                if (expr == null) continue;
                String operandStr = operand == null ? null : String.valueOf(operand);
                switch (operator) {
                    case "$eq" -> predicates.add(cb.equal(expr, operandStr));
                    case "$ne" -> predicates.add(cb.notEqual(expr, operandStr));
                    case "$gt" -> predicates.add(cb.greaterThan(expr, operandStr));
                    case "$gte" -> predicates.add(cb.greaterThanOrEqualTo(expr, operandStr));
                    case "$lt" -> predicates.add(cb.lessThan(expr, operandStr));
                    case "$lte" -> predicates.add(cb.lessThanOrEqualTo(expr, operandStr));
                    case "$regex" -> predicates.add(cb.like(expr, "%" + operandStr + "%"));
                    default -> { }
                }
            }
        } else {
            Expression<String> expr = resolveStringExpression(key, root, cb);
            if (expr != null) {
                predicates.add(cb.equal(expr, value == null ? null : String.valueOf(value)));
            }
        }
    }

    private Expression<String> resolveStringExpression(String key, Root<UserEntity> root, CriteriaBuilder cb) {
        if (key.startsWith("extra.")) {
            String jsonKey = key.substring("extra.".length());
            if (jsonKey.isBlank()) return null;
            return cb.function("jsonb_extract_path_text", String.class, root.get("extra"), cb.literal(jsonKey));
        }
        // top-level known fields
        return switch (key) {
            case "_id", "id" -> root.get("id").as(String.class);
            case "email" -> root.get("email");
            case "name" -> root.get("name");
            case "phone" -> root.get("phone");
            case "type" -> root.get("type");
            case "address" -> root.get("address");
            case "image" -> root.get("image");
            case "createdAt" -> root.get("createdAt").as(String.class);
            case "updatedAt" -> root.get("updatedAt").as(String.class);
            default -> null;
        };
    }

    private Sort parseSort(String sortParam) {
        Sort defaultSort = Sort.by(Sort.Direction.DESC, "id");
        if (!hasText(sortParam)) return defaultSort;
        try {
            Map<String, Object> sortMap = parseJsonMap(sortParam.trim());
            if (sortMap.isEmpty()) return defaultSort;
            List<Sort.Order> orders = new ArrayList<>();
            for (Map.Entry<String, Object> entry : sortMap.entrySet()) {
                String field = mapSortField(entry.getKey());
                if (field == null) continue;
                int dir = toInt(entry.getValue(), -1);
                orders.add(dir >= 0 ? Sort.Order.asc(field) : Sort.Order.desc(field));
            }
            return orders.isEmpty() ? defaultSort : Sort.by(orders);
        } catch (Exception e) {
            return defaultSort;
        }
    }

    private Map<String, Object> parseJsonMap(String json) throws Exception {
        try {
            return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
        } catch (Exception e) {
            // 스펙 예시의 single quote JSON도 허용
            String normalized = json.replace('\'', '"');
            return objectMapper.readValue(normalized, new TypeReference<Map<String, Object>>() {});
        }
    }

    private String mapSortField(String key) {
        if (key == null) return null;
        return switch (key) {
            case "_id", "id" -> "id";
            case "email" -> "email";
            case "name" -> "name";
            case "phone" -> "phone";
            case "type" -> "type";
            case "address" -> "address";
            case "createdAt" -> "createdAt";
            case "updatedAt" -> "updatedAt";
            default -> null;
        };
    }

    private int toInt(Object value, int defaultValue) {
        if (value instanceof Number n) return n.intValue();
        if (value instanceof String s) {
            try { return Integer.parseInt(s.trim()); } catch (NumberFormatException ignored) { }
        }
        return defaultValue;
    }

    private boolean hasText(String s) {
        return s != null && !s.trim().isEmpty();
    }

    private String resolveOAuthLoginType(Map<String, Object> extra) {
        if (extra == null) return "google";
        Object iss = extra.get("iss");
        if (iss != null) {
            String issStr = String.valueOf(iss).toLowerCase();
            if (issStr.contains("google")) return "google";
            if (issStr.contains("github")) return "github";
        }
        Object provider = extra.get("provider");
        if (provider != null) return String.valueOf(provider);
        return "google";
    }
}