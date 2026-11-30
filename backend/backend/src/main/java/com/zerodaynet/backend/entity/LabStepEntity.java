package com.zerodaynet.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(
        name = "lab_steps",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_lab_steps_lab_step_number", columnNames = {"lab_id", "step_number"})
        }
)
public class LabStepEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "lab_id", nullable = false)
    private VulnerabilityLabEntity lab;

    @Column(name = "step_number", nullable = false)
    private Integer stepNumber;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(name = "command_or_action", nullable = false, columnDefinition = "TEXT")
    private String commandOrAction;

    @Column(name = "expected_output", nullable = false, columnDefinition = "TEXT")
    private String expectedOutput;

    @Column(name = "check_point", nullable = false, columnDefinition = "TEXT")
    private String checkPoint;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public VulnerabilityLabEntity getLab() {
        return lab;
    }

    public void setLab(VulnerabilityLabEntity lab) {
        this.lab = lab;
    }

    public Integer getStepNumber() {
        return stepNumber;
    }

    public void setStepNumber(Integer stepNumber) {
        this.stepNumber = stepNumber;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCommandOrAction() {
        return commandOrAction;
    }

    public void setCommandOrAction(String commandOrAction) {
        this.commandOrAction = commandOrAction;
    }

    public String getExpectedOutput() {
        return expectedOutput;
    }

    public void setExpectedOutput(String expectedOutput) {
        this.expectedOutput = expectedOutput;
    }

    public String getCheckPoint() {
        return checkPoint;
    }

    public void setCheckPoint(String checkPoint) {
        this.checkPoint = checkPoint;
    }
}
