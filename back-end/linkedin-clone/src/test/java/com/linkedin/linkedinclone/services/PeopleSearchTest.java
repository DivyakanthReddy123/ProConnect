package com.linkedin.linkedinclone.services;

import com.linkedin.linkedinclone.dto.PersonView;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PeopleSearchTest {

    private final List<PersonView> people = Arrays.asList(
            new PersonView(1L, "José", "García", "Porto", "Data engineer", null, null),
            new PersonView(2L, "Joan", "Miles", null, null, "Northwind", null));

    @Test
    void looksAtTheStartOfEveryWordWithOrWithoutAccents() {
        assertEquals("[Joan Miles, José García]", found("jo"));
        assertEquals("[José García]", found("garcia data"));
        assertEquals("[Joan Miles]", found("North"));
        assertEquals("[]", found("wind"));
        assertEquals("[]", found(" ?! "));
    }

    @Test
    void forgivesOneSlipOfTheFingerInAName() {
        assertEquals("[José García]", found("Gracia"));
        assertEquals("[José García]", found("Garca"));
        assertEquals("[Joan Miles]", found("Milse"));
        assertEquals("[Joan Miles]", found("Miless"));
        assertEquals("[]", found("Millers"));
        assertEquals("[]", found("Joe"));
    }

    private String found(String query) {
        return PeopleSearch.find(people, query).stream().map(PeopleSearch::nameOf).collect(Collectors.toList()).toString();
    }
}
