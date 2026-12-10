package com.bharatbullion.dto;

public record CityRateDto(
        String city,
        String state,
        long gold24k10g,
        long gold22k10g,
        long gold18k10g,
        long silver1kg,
        long silver10g
) {}
