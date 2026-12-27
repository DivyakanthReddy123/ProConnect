package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.ApplicantView;
import com.linkedin.linkedinclone.dto.DashboardView;
import com.linkedin.linkedinclone.dto.JobDetails;
import com.linkedin.linkedinclone.dto.JobView;
import com.linkedin.linkedinclone.services.JobsService;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import javax.validation.Valid;
import java.util.List;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class JobsController {

    private final JobsService jobsService;

    @PostMapping("/in/{id}/new-job")
    public JobView newJob(@PathVariable Long id, @Validated(JobDetails.New.class) @RequestBody JobDetails job) {
        return jobsService.post(id, job);
    }

    @GetMapping("/in/{id}/jobs")
    public List<JobView> getJobs(@PathVariable Long id) {
        return jobsService.latest(id);
    }

    @GetMapping("/in/{id}/recommended-jobs")
    public List<JobView> getRecommendedJobs(@PathVariable Long id) {
        return jobsService.relevant(id);
    }

    @GetMapping("/in/{id}/recruiter/jobs")
    public List<JobView> getRecruiterJobs(@PathVariable Long id) {
        return jobsService.postedBy(id);
    }

    @GetMapping("/in/{id}/recruiter/dashboard")
    public DashboardView getRecruiterDashboard(@PathVariable Long id) {
        return jobsService.dashboard(id);
    }

    @GetMapping("/in/{id}/jobs/{jobId}")
    public JobView getJob(@PathVariable Long id, @PathVariable Long jobId) {
        return jobsService.one(id, jobId);
    }

    @PutMapping("/in/{id}/jobs/{jobId}")
    public JobView updateJob(@PathVariable Long id, @PathVariable Long jobId, @Valid @RequestBody JobDetails changes) {
        return jobsService.change(id, jobId, changes);
    }

    @DeleteMapping("/in/{id}/jobs/{jobId}")
    public void deleteJob(@PathVariable Long id, @PathVariable Long jobId) {
        jobsService.remove(id, jobId);
    }

    @PutMapping("/in/{id}/jobs/make-application/{jobId}")
    public JobView newApplication(@PathVariable Long id, @PathVariable Long jobId) {
        return jobsService.apply(id, jobId);
    }

    @PutMapping("/in/{id}/jobs/{jobId}/saved")
    public void saveJob(@PathVariable Long id, @PathVariable Long jobId) {
        jobsService.save(id, jobId);
    }

    @DeleteMapping("/in/{id}/jobs/{jobId}/saved")
    public void forgetJob(@PathVariable Long id, @PathVariable Long jobId) {
        jobsService.forget(id, jobId);
    }

    @GetMapping("/in/{id}/jobs/{jobId}/applicants")
    public List<ApplicantView> getJobApplicants(@PathVariable Long id, @PathVariable Long jobId) {
        return jobsService.applicants(id, jobId);
    }
}
