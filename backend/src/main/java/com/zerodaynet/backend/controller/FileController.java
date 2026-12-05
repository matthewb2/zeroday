package com.zerodaynet.backend.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Tag(name = "Files", description = "파일 업로드 API")
@RestController
@RequestMapping("/files")
public class FileController {

    private final Path uploadDir;

    public FileController(@Value("${app.upload-dir:uploads}") String uploadDir) {
        this.uploadDir = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    @PostMapping(value = {"", "/"}, consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> uploadFiles(
            @RequestParam(value = "attach", required = false) List<MultipartFile> attach,
            HttpServletRequest request
    ) {
        if (attach == null) {
            return unprocessable("첨부 파일 필드명은 attach로 지정해야 합니다.");
        }

        List<MultipartFile> files = attach.stream()
                .filter(f -> f != null && !f.isEmpty())
                .toList();

        if (files.isEmpty()) {
            return unprocessable("첨부 파일 필드명은 attach로 지정해야 합니다.");
        }

        if (files.size() > 10) {
            return unprocessable("한번에 최대 10개 까지 파일을 업로드할 수 있습니다.");
        }

        try {
            Files.createDirectories(uploadDir);
        } catch (IOException e) {
            return serverError();
        }

        String baseUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
                .build()
                .toUriString();

        List<Map<String, String>> items = new ArrayList<>();
        for (MultipartFile file : files) {
            String originalName = sanitizeOriginalName(file.getOriginalFilename());
            String storedName = buildStoredName(originalName);

            try {
                Path target = uploadDir.resolve(storedName).normalize();
                if (!target.getParent().equals(uploadDir)) {
                    return serverError();
                }
                Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                return serverError();
            }

            Map<String, String> item = new LinkedHashMap<>();
            item.put("name", originalName);
            item.put("path", baseUrl + "/files/" + storedName);
            items.add(item);
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 1);
        body.put("item", items);
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    private String sanitizeOriginalName(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return "file";
        }
        String name = Path.of(originalFilename).getFileName().toString();
        name = name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        return name.isEmpty() ? "file" : name;
    }

    private String buildStoredName(String originalName) {
        String ext = "";
        int dot = originalName.lastIndexOf('.');
        if (dot > 0 && dot < originalName.length() - 1) {
            ext = originalName.substring(dot).toLowerCase();
            if (!ext.matches("\\.[a-z0-9]{1,10}")) {
                ext = "";
            }
        }
        return UUID.randomUUID().toString().replace("-", "") + ext;
    }

    private ResponseEntity<Map<String, Object>> unprocessable(String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 0);
        body.put("message", message);
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(body);
    }

    private ResponseEntity<Map<String, Object>> serverError() {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("ok", 0);
        body.put("message", "요청하신 작업 처리에 실패했습니다. 잠시 후 다시 이용해 주시기 바랍니다.");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }
}
