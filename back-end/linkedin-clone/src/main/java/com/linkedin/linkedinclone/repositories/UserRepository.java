package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.delivery.Recipient;
import com.linkedin.linkedinclone.dto.PersonView;
import com.linkedin.linkedinclone.enumerations.RoleType;
import com.linkedin.linkedinclone.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    @Query("SELECT u FROM User u WHERE u.username  = :email ")
    User findUserByUsername(@PathVariable String email);

    @Query("SELECT u FROM User u WHERE u.username  = :email ")
    Optional<User> findByUsername(@PathVariable String email);

    @Query("SELECT u FROM User u JOIN u.roles r WHERE r.name = :name ")
    List<User> findByRole(@PathVariable RoleType name);

    /** Everyone but this person and the administrators, with no more than a list shows. */
    @Query("select new com.linkedin.linkedinclone.dto.PersonView(u.id, u.name, u.surname, u.city, u.currentJob, u.currentCompany, p.id) "
            + "from User u left join u.profilePicture p where u.id <> :id and u.id not in "
            + "(select admin.id from User admin join admin.roles r where r.name = com.linkedin.linkedinclone.enumerations.RoleType.ADMIN)")
    List<PersonView> findMembersExcept(@Param("id") Long id);

    /** Person and job title. */
    @Query("select u.id, u.currentJob from User u where u.id in :people and u.currentJob is not null")
    List<Object[]> findJobTitles(@Param("people") Collection<Long> people);

    /** Where to reach everyone with this role, except the person who has the news. */
    @Query("select new com.linkedin.linkedinclone.delivery.Recipient(u.id, u.name, u.username, u.phoneNumber) from User u join u.roles r where r.name = :role and u.id <> :except")
    List<Recipient> findRecipients(@Param("role") RoleType role, @Param("except") Long except);
}
