package com.linkedin.linkedinclone;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Posting a job, finding it and applying for it. The tests share their jobs, so each of them looks for its own. */
class JobsTest extends ApiTest {

    @Test
    void aJobSaysHowManyAppliedButNotWho() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        long job = daniel.offer("Backend engineer");

        JsonNode sent = maya.put("/in/{me}/jobs/make-application/" + job, body()).body();
        assertEquals("1 true", sent.get("applicants") + " " + sent.get("applied"));

        Reply jobs = professional("Priya").get("/in/{me}/jobs");
        JsonNode seen = find(jobs.body(), "id", String.valueOf(job));
        assertEquals("1 false", seen.get("applicants") + " " + seen.get("applied"));
        assertEquals("Daniel", seen.get("userMadeBy").get("name").asString());
        assertFalse(jobs.text.contains("Maya"));
        assertFalse(jobs.text.contains(daniel.email));
        assertEquals(seen.get("applicants"), daniel.get("/in/{me}/recruiter/jobs").body().get(0).get("applicants"));
    }

    @Test
    void onlyJobSeekersApplyOnceAndForOpenJobs() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        long job = daniel.offer("Backend engineer");
        long closed = daniel.offer("Filled job");
        daniel.put("/in/{me}/jobs/" + closed, body("status", "CLOSED")).body();
        maya.put("/in/{me}/jobs/make-application/" + job, body()).body();

        Reply again = maya.put("/in/{me}/jobs/make-application/" + job, body());
        assertEquals("400 Application has already been made!", again.status + " " + again.message());
        Reply late = maya.put("/in/{me}/jobs/make-application/" + closed, body());
        assertEquals("400 This job is closed", late.status + " " + late.message());
        Reply recruiter = recruiter("Rita").put("/in/{me}/jobs/make-application/" + job, body());
        assertEquals("403 Recruiters cannot apply to jobs.", recruiter.status + " " + recruiter.message());
        assertEquals(404, maya.put("/in/{me}/jobs/make-application/999999", body()).status);
        assertEquals(1, daniel.get("/in/{me}/jobs/" + job).body().get("applicants").asInt());
    }

    @Test
    void twoClicksOnApplyAreOneApplication() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        for (int turn = 1; turn <= 5; turn++) {
            long job = daniel.offer("Backend engineer " + turn);
            String apply = "/in/{me}/jobs/make-application/" + job;

            List<Reply> replies = atOnce(() -> maya.put(apply, body()), () -> maya.put(apply, body()));

            assertTrue(replies.stream().anyMatch((reply) -> reply.status == 200));
            for (Reply reply : replies) {
                assertTrue(reply.status == 200 || reply.status < 500 && !reply.message().isEmpty(), reply.text);
            }
            assertEquals(1, daniel.get("/in/{me}/jobs/" + job).body().get("applicants").asInt());
        }
    }

    @Test
    void theRecruiterSeesWhoAppliedWithTheirPublicSkills() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        for (String skill : new String[] {"Java", "Spring", "SQL", "Docker", "Go"}) {
            maya.put("/in/{me}/profile/new-info", body("type", "SKILL", "description", skill, "isPublic", skill.equals("SQL") ? 0 : 1)).body();
        }
        long job = daniel.offer("Backend engineer");
        maya.put("/in/{me}/jobs/make-application/" + job, body()).body();
        professional("Ben").put("/in/{me}/jobs/make-application/" + job, body()).body();

        Reply applicants = daniel.get("/in/{me}/jobs/" + job + "/applicants");
        assertEquals("[Ben, Maya]", all(applicants.body(), "name").toString());
        assertEquals("[Java, Spring, Docker, Go]", all(applicants.body().get(1).get("skills"), "description").toString());
        assertFalse(applicants.text.contains("@example.com"));
        assertEquals(403, recruiter("Rita").get("/in/{me}/jobs/" + job + "/applicants").status);
        assertEquals(403, maya.get("/in/{me}/jobs/" + job + "/applicants").status);
    }

    @Test
    void aClosedJobStaysWithThoseWhoAppliedForIt() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        Member priya = professional("Priya");
        long job = daniel.offer("Backend engineer");
        maya.put("/in/{me}/jobs/make-application/" + job, body()).body();
        assertEquals("CLOSED", daniel.put("/in/{me}/jobs/" + job, body("status", "CLOSED")).body().get("status").asString());

        String id = String.valueOf(job);
        assertTrue(all(maya.get("/in/{me}/jobs").body(), "id").contains(id));
        assertTrue(all(daniel.get("/in/{me}/jobs").body(), "id").contains(id));
        assertFalse(all(priya.get("/in/{me}/jobs").body(), "id").contains(id));
        assertFalse(all(maya.get("/in/{me}/recommended-jobs").body(), "id").contains(id));
        // Someone with a link to it can still see that it is closed
        assertEquals("CLOSED", priya.get("/in/{me}/jobs/" + job).body().get("status").asString());
    }

    @Test
    void aNewJobNeedsATitleAndADescriptionAndGetsTheCompany() throws Exception {
        Member daniel = recruiter("Daniel");
        daniel.put("/in/{me}/editJob", body("currentCompany", "Northwind", "city", "Boston")).body();

        assertEquals("Please enter the job title", daniel.post("/in/{me}/new-job", body("description", "What you will do")).message());
        assertEquals("Please describe the job", daniel.post("/in/{me}/new-job", body("title", "Nurse", "description", " ")).message());
        assertEquals("Please enter 1 or more openings",
                daniel.post("/in/{me}/new-job", body("title", "Nurse", "description", "Care", "numberOfOpenings", 0)).message());
        Reply notARecruiter = professional("Maya").post("/in/{me}/new-job", body("title", "Nurse", "description", "Care"));
        assertEquals("403 Only recruiters can post jobs.", notARecruiter.status + " " + notARecruiter.message());

        // Who posted it and when is not up to the person who sends it
        JsonNode job = daniel.post("/in/{me}/new-job", body("title", " Nurse ", "description", "Care", "companyName", "", "timestamp", "1999-01-01T00:00:00Z",
                "userMadeBy", body("id", 1), "id", 1)).body();
        assertEquals("Nurse Northwind Boston ACTIVE", job.get("title").asString() + " " + job.get("companyName").asString() + " "
                + job.get("location").asString() + " " + job.get("status").asString());
        assertEquals(daniel.id, job.get("userMadeBy").get("id").asLong());
        assertFalse(job.get("timestamp").asString().startsWith("1999"));
    }

    @Test
    void onlyTheRecruiterChangesAJobAndOnlyWhatIsGiven() throws Exception {
        Member daniel = recruiter("Daniel");
        JsonNode job = daniel.post("/in/{me}/new-job", body("title", "Nurse", "description", "Care", "salary", "$90k", "numberOfOpenings", 2)).body();
        String address = "/in/{me}/jobs/" + job.get("id");

        JsonNode changed = daniel.put(address, body("salary", "", "location", "Boston")).body();
        assertEquals("Nurse||Boston|2|ACTIVE", changed.get("title").asString() + "|" + changed.get("salary").asString() + "|" + changed.get("location").asString()
                + "|" + changed.get("numberOfOpenings") + "|" + changed.get("status").asString());

        assertEquals("Please enter the job title", daniel.put(address, body("title", " ")).message());
        assertEquals(400, daniel.put(address, body("status", "DELETED")).status);
        Reply someoneElse = recruiter("Rita").put(address, body("title", "Mine"));
        assertEquals("403 You can update only your own job posts.", someoneElse.status + " " + someoneElse.message());
        assertEquals("Nurse", daniel.get(address).body().get("title").asString());
    }

    @Test
    void aDeletedJobTakesEverythingAboutItAlongButNotTheRecruiter() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        long job = daniel.offer("Backend engineer");
        long other = daniel.offer("Nurse");
        maya.put("/in/{me}/jobs/make-application/" + job, body()).body();
        assertEquals(2, maya.get("/in/{me}/notifications").body().size());

        Reply someoneElse = recruiter("Rita").delete("/in/{me}/jobs/" + job);
        assertEquals("403 You can delete only your own job posts.", someoneElse.status + " " + someoneElse.message());
        assertEquals(200, daniel.delete("/in/{me}/jobs/" + job).status);

        assertEquals(404, daniel.get("/in/{me}/jobs/" + job).status);
        assertEquals("[Nurse]", all(daniel.get("/in/{me}/recruiter/jobs").body(), "title").toString());
        JsonNode notes = maya.get("/in/{me}/notifications").body();
        assertEquals("[" + other + "]", "[" + notes.get(0).get("new_job").get("id") + "]");
        assertEquals(1, notes.size());
        assertEquals("Daniel", daniel.get("/in/{me}").body().get("name").asString());
    }

    @Test
    void relevantJobsStartWithWhatFitsMeAndEndWithWhatIAppliedFor() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        maya.put("/in/{me}/profile/new-info", body("type", "SKILL", "description", "Kubernetes", "isPublic", 1)).body();
        long gardener = daniel.offer("Gardener");
        long fits = daniel.offer("Kubernetes administrator");
        long driver = daniel.offer("Bus driver");

        List<String> relevant = all(maya.get("/in/{me}/recommended-jobs").body(), "id");
        assertEquals(String.valueOf(fits), relevant.get(0));
        assertTrue(relevant.contains(String.valueOf(gardener)) && relevant.contains(String.valueOf(driver)));

        maya.put("/in/{me}/jobs/make-application/" + fits, body()).body();
        relevant = all(maya.get("/in/{me}/recommended-jobs").body(), "id");
        assertEquals(String.valueOf(fits), relevant.get(relevant.size() - 1));
    }

    @Test
    void theDashboardAddsUpAndShowsTheLatestJobs() throws Exception {
        Member daniel = recruiter("Daniel");
        long first = daniel.offer("Job 1");
        for (int number = 2; number <= 6; number++) {
            daniel.offer("Job " + number);
        }
        professional("Maya").put("/in/{me}/jobs/make-application/" + first, body()).body();
        daniel.put("/in/{me}/jobs/" + first, body("status", "CLOSED")).body();

        JsonNode dashboard = daniel.get("/in/{me}/recruiter/dashboard").body();
        assertEquals("6 5 1", dashboard.get("totalJobsPosted") + " " + dashboard.get("totalActiveJobs") + " " + dashboard.get("totalApplicants"));
        assertEquals("[Job 6, Job 5, Job 4, Job 3, Job 2]", all(dashboard.get("recentJobs"), "title").toString());
        assertEquals("[Job 6, Job 5, Job 4, Job 3, Job 2, Job 1]", all(daniel.get("/in/{me}/recruiter/jobs").body(), "title").toString());
    }

    @Test
    void savedJobsStayWithTheAccount() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        long job = daniel.offer("Backend engineer");
        assertEquals(200, maya.put("/in/{me}/jobs/" + job + "/saved", body()).status);
        assertEquals(200, maya.put("/in/{me}/jobs/" + job + "/saved", body()).status);
        assertEquals(404, maya.put("/in/{me}/jobs/999999/saved", body()).status);
        daniel.put("/in/{me}/jobs/" + job, body("status", "CLOSED")).body();

        assertTrue(find(maya.get("/in/{me}/jobs").body(), "id", String.valueOf(job)).get("saved").asBoolean());
        assertFalse(daniel.get("/in/{me}/jobs/" + job).body().get("saved").asBoolean());

        assertEquals(200, maya.delete("/in/{me}/jobs/" + job + "/saved").status);
        assertFalse(all(maya.get("/in/{me}/jobs").body(), "id").contains(String.valueOf(job)));
        maya.put("/in/{me}/jobs/" + job + "/saved", body());
        assertEquals(200, daniel.delete("/in/{me}/jobs/" + job).status);
        assertFalse(all(maya.get("/in/{me}/jobs").body(), "id").contains(String.valueOf(job)));
    }

    @Test
    void myRecordHasTheLastJobIAppliedFor() throws Exception {
        Member daniel = recruiter("Daniel");
        Member maya = professional("Maya");
        long nurse = daniel.offer("Nurse");
        long baker = daniel.offer("Baker");
        assertTrue(maya.get("/in/{me}").body().get("lastApplication").isNull());

        maya.put("/in/{me}/jobs/make-application/" + baker, body()).body();
        maya.put("/in/{me}/jobs/make-application/" + nurse, body()).body();
        daniel.put("/in/{me}/jobs/" + nurse, body("status", "CLOSED")).body();

        JsonNode last = maya.get("/in/{me}").body().get("lastApplication");
        assertEquals("Nurse CLOSED", last.get("title").asString() + " " + last.get("status").asString());
        daniel.delete("/in/{me}/jobs/" + nurse);
        assertEquals("Baker", maya.get("/in/{me}").body().get("lastApplication").get("title").asString());
    }
}
