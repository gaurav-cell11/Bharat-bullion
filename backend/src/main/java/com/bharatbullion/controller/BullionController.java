package com.bharatbullion.controller;

import com.bharatbullion.dto.CityRateDto;
import com.bharatbullion.dto.RatesDashboardResponse;
import com.bharatbullion.service.BullionRateService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/rates")
public class BullionController {

    private final BullionRateService rateService;

    public BullionController(BullionRateService rateService) {
        this.rateService = rateService;
    }

    @GetMapping("/all")
    public ResponseEntity<RatesDashboardResponse> getAllRates() {
        return ResponseEntity.ok(rateService.getCachedDashboard());
    }

    @GetMapping("/city/{cityName}")
    public ResponseEntity<CityRateDto> getCityRate(@PathVariable String cityName) {
        return rateService.getCityRate(cityName)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/refresh")
    public ResponseEntity<RatesDashboardResponse> forceRefresh() {
        return ResponseEntity.ok(rateService.fetchAndCacheLiveRates());
    }
}
