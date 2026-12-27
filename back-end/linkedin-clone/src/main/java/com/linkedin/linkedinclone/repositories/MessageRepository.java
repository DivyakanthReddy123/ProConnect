package com.linkedin.linkedinclone.repositories;

import com.linkedin.linkedinclone.model.Message;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findByChatIdOrderByIdDesc(Long chatId, Pageable howMany);

    /** The last message in each of someone's conversations. */
    @Query("select m from Message m where m.id in "
            + "(select max(last.id) from Message last join last.chat c join c.users u where u.id = :userId group by c.id)")
    List<Message> findLastOfEach(@Param("userId") Long userId);

    /** What was written after this message in all of someone's conversations. */
    @Query("select m from Message m join m.chat c join c.users u where u.id = :userId and m.id > :after order by m.id")
    List<Message> findAfter(@Param("userId") Long userId, @Param("after") Long after, Pageable howMany);
}
