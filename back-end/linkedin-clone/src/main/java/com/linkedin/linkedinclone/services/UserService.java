package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.exceptions.UserNotFoundException;
import com.linkedin.linkedinclone.model.*;
import com.linkedin.linkedinclone.repositories.*;
import com.linkedin.linkedinclone.utils.Utils;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
@AllArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public List<User> getAllUsers(){
        return userRepository.findAll();
    }

    public List<User> getUsers(){
        Set<User> usersWithoutAdmin = new HashSet<>();
        List<User> users = userRepository.findAll();
        System.out.println("++++++++++++++++++++");
        for (User u: users){

            if(!u.getName().equals("admin")){
                System.out.println(u.getName());
                usersWithoutAdmin.add(u);
            }
        }
        System.out.println("++++++++++++++++++++");
        return new ArrayList<>(usersWithoutAdmin);
    }

    public Integer hasApplied(User u,Job j){
        for(Job jj: u.getJobApplied()){
            if(jj.getId()==j.getId())
                return 1;
        }

        for(Job jj: u.getJobsCreated()){
            if(jj.getId()==j.getId())
                return 0;
        }

        return -1;
    }

    public Integer matchingSkills(User u,Job j){

        Set<SkillsAndExperience> skills =  u.getSkills();
        Integer avgDistance = 0;
        for(SkillsAndExperience s:skills){
            Integer editDist = Utils.minDistance(s.getDescription().toLowerCase(),j.getTitle().toLowerCase());

            System.out.println("User: "+u.getName());
            System.out.println("Job: "+j.getTitle());
            System.out.println("Skills: "+s.getDescription());
            System.out.println("Score: "+editDist+"\n\n");
            avgDistance += editDist;
        }
        if(u.getCurrentJob()!=null)
            avgDistance += Utils.minDistance(u.getCurrentJob().toLowerCase(),j.getTitle().toLowerCase());
        if (avgDistance != 0) {
            System.out.println("Avg Score: " + (int) (((double) avgDistance) / ((double) skills.size())));
            return (int) (((double) avgDistance) / ((double) skills.size()));
        } else {
            return -1;
        }
    }
}
