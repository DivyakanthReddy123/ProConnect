package com.linkedin.linkedinclone.recommendation;


import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.model.Job;
import com.linkedin.linkedinclone.model.User;
import com.linkedin.linkedinclone.repositories.JobsRepository;
import com.linkedin.linkedinclone.repositories.RoleRepository;
import com.linkedin.linkedinclone.repositories.UserRepository;
import com.linkedin.linkedinclone.services.UserService;
import com.opencsv.CSVReader;
import com.opencsv.exceptions.CsvValidationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.io.FileNotFoundException;
import java.io.FileReader;
import java.io.IOException;
import java.util.*;

public class RecommendationAlgos {

    public void recommendedJobs(UserRepository userRepository, JobsRepository jobsRepository, UserService userService) {

        List<User> userList = userService.getUsers();
        List<Job> jobList = jobsRepository.findAll();

        System.out.println("userList.size = "+userList.size());
        System.out.println("jobList.size = "+jobList.size());

        if(userList.size() > 0 && jobList.size() > 0) {
            double[][] matrix = new double[userList.size()][jobList.size()];

            for (int u = 0; u < userList.size(); u++) {
                int count = 0;
                double val = 0;
                for (int d = 0; d < jobList.size(); d++) {
                    /*
                        Scoring:
                        --------------------------------
                        Average edit distance between:
                         - user skills and
                         - job title.
                    */
                    matrix[u][d] = userService.matchingSkills(userList.get(u),jobList.get(d));
                    if (matrix[u][d] != -1) {
                        val += matrix[u][d];
                        count++;
                    } else
                        matrix[u][d] = -2;
                }

                for(int d = 0 ; d < jobList.size(); d++){
                    if (matrix[u][d] == -2 && count != 0)
                        matrix[u][d] = val / count;
                    else if(count == 0) {
                        matrix[u][d] = -1;
                    }
                }

            }


            Recommendation recommendation = new Recommendation();
            recommendation.print(matrix);
            double[][] results = recommendation.matrix_factorization(matrix, 2, 0.0002, 0.0);
            System.out.println("> MATRIX:");
            recommendation.print(matrix);
            System.out.println("> RESULTS:");
            recommendation.print(results);

            for (int u = 0; u < userList.size(); u++) {
                List<Job> jobs = new ArrayList<>();
                List<Pair> pairs = new ArrayList<>();
                for (int d = 0; d < jobList.size(); d++) {
                    if (matrix[u][d] != -1)
                        pairs.add(new Pair(d, results[u][d]));
                }
                pairs.sort((Pair p1, Pair p2) -> Double.compare(p2.value, p1.value));
                if (pairs.size() > 0) {
                    System.out.println("\n\nFor user: "+userList.get(u).getName());
                    for (int i = 0; i < pairs.size(); i++) {
                        System.out.println(jobList.get(pairs.get(i).index).getTitle() +" with "+pairs.get(i).value);

                        jobs.add(jobList.get(pairs.get(i).index));
                    }
                    userList.get(u).setRecommendedJobs(jobs);
                }
            }

            userRepository.saveAll(userList);

        }

    }
}
