package com.bharatbullion;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class BharatBullionApplication {
    public static void main(String[] args) {
        SpringApplication.run(BharatBullionApplication.class, args);
    }
}
