package com.zerodaynet.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "lab_screenshots")
public class LabScreenshotEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lab_id", nullable = false)
    private VulnerabilityLabEntity lab;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(length = 255)
    private String name;

    @Column(length = 1024)
    private String path;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public VulnerabilityLabEntity getLab() { return lab; }
    public void setLab(VulnerabilityLabEntity lab) { this.lab = lab; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPath() { return path; }
    public void setPath(String path) { this.path = path; }
}
