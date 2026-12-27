package com.linkedin.linkedinclone.controllers;

import com.linkedin.linkedinclone.dto.LinkView;
import com.linkedin.linkedinclone.dto.PersonView;
import com.linkedin.linkedinclone.dto.SuggestionView;
import com.linkedin.linkedinclone.services.ConnectionService;
import com.linkedin.linkedinclone.services.PeopleService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class NetworkController {

    private final ConnectionService connectionService;
    private final PeopleService peopleService;

    @GetMapping("/in/{id}/search/{searchQuery}")
    public List<PersonView> search(@PathVariable Long id, @PathVariable String searchQuery) {
        return peopleService.search(id, searchQuery);
    }

    @GetMapping("/in/{id}/network")
    public List<PersonView> getNetwork(@PathVariable Long id) {
        return peopleService.network(id);
    }

    @GetMapping("/in/{id}/network/suggestions")
    public List<SuggestionView> getSuggestions(@PathVariable Long id) {
        return peopleService.suggestions(id);
    }

    @GetMapping("/in/{id}/request/{otherUserId}")
    public boolean hasSendRequest(@PathVariable Long id, @PathVariable Long otherUserId) {
        return connectionService.isAsked(id, otherUserId);
    }

    @PutMapping("/in/{id}/new-connection/{newUserId}")
    public LinkView addToConnections(@PathVariable Long id, @PathVariable Long newUserId) {
        return connectionService.ask(id, newUserId);
    }

    @PutMapping("/in/{id}/notifications/{connectionId}/accept-connection")
    public LinkView acceptConnection(@PathVariable Long id, @PathVariable Long connectionId) {
        return connectionService.accept(id, connectionId);
    }
}
