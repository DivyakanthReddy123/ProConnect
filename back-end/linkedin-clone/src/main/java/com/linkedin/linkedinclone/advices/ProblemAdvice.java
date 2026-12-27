package com.linkedin.linkedinclone.advices;

import com.linkedin.linkedinclone.dto.Problem;
import com.linkedin.linkedinclone.exceptions.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/** Turns what went wrong into one kind of answer. Anything not listed here is a server error and says nothing about its cause. */
@Slf4j
@RestControllerAdvice
public class ProblemAdvice {

    @ExceptionHandler
    public ResponseEntity<Problem> handle(ApiException problem) {
        return answer(problem.getStatus(), problem.getMessage());
    }

    /** A field that is empty, too long or in the wrong form. */
    @ExceptionHandler
    public ResponseEntity<Problem> handle(MethodArgumentNotValidException problem) {
        return answer(HttpStatus.BAD_REQUEST, problem.getBindingResult().getAllErrors().get(0).getDefaultMessage());
    }

    @ExceptionHandler
    public ResponseEntity<Problem> handle(HttpMessageNotReadableException problem) {
        return answer(HttpStatus.BAD_REQUEST, "The request could not be read");
    }

    /** An address with a word where a number belongs. */
    @ExceptionHandler
    public ResponseEntity<Problem> handle(MethodArgumentTypeMismatchException problem) {
        return answer(HttpStatus.NOT_FOUND, "This page was not found");
    }

    @ExceptionHandler
    public ResponseEntity<Problem> handle(MaxUploadSizeExceededException problem) {
        return answer(HttpStatus.BAD_REQUEST, "The photos are too large. Please choose smaller ones.");
    }

    /** Two requests at the same moment, such as two clicks on Apply: only one of them can be right. */
    @ExceptionHandler({DataIntegrityViolationException.class, ConcurrencyFailureException.class})
    public ResponseEntity<Problem> handleConflict(DataAccessException problem) {
        log.info("Not saved: {}", problem.getMessage());
        return answer(HttpStatus.CONFLICT, "This couldn’t be saved. Please reload the page and try again.");
    }

    private ResponseEntity<Problem> answer(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(new Problem(status, message));
    }
}
