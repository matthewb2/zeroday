package com.zerodaynet.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(
        name = "code_lines",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_code_lines_pattern_variant_line",
                        columnNames = {"pattern_id", "variant", "line_number"}
                )
        }
)
public class CodeLineEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pattern_id", nullable = false)
    private VulnerabilityPatternEntity pattern;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private CodeVariant variant;

    @Column(name = "line_number", nullable = false)
    private Integer lineNumber;

    @Column(name = "code_text", nullable = false, columnDefinition = "TEXT")
    private String codeText;

    @Column(length = 16)
    private String highlight;

    @Column(columnDefinition = "TEXT")
    private String note;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public VulnerabilityPatternEntity getPattern() {
        return pattern;
    }

    public void setPattern(VulnerabilityPatternEntity pattern) {
        this.pattern = pattern;
    }

    public CodeVariant getVariant() {
        return variant;
    }

    public void setVariant(CodeVariant variant) {
        this.variant = variant;
    }

    public Integer getLineNumber() {
        return lineNumber;
    }

    public void setLineNumber(Integer lineNumber) {
        this.lineNumber = lineNumber;
    }

    public String getCodeText() {
        return codeText;
    }

    public void setCodeText(String codeText) {
        this.codeText = codeText;
    }

    public String getHighlight() {
        return highlight;
    }

    public void setHighlight(String highlight) {
        this.highlight = highlight;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
