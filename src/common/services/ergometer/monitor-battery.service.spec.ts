import { TestBed } from "@angular/core/testing";
import { finalize, Observable, Subject } from "rxjs";
import { beforeEach, describe, expect, it, Mock, vi } from "vitest";

import { ErgGenericDataService } from "./erg-generic-data.service";
import { MonitorBatteryService } from "./monitor-battery.service";

describe("MonitorBatteryService", (): void => {
    let batteryLevel: Subject<number>;
    let finalizeSpy: Mock<() => void>;
    let streamSpy: Mock<() => Observable<number>>;
    let service: MonitorBatteryService;

    beforeEach((): void => {
        batteryLevel = new Subject<number>();
        finalizeSpy = vi.fn();
        streamSpy = vi.fn().mockReturnValue(batteryLevel.pipe(finalize((): void => finalizeSpy())));

        TestBed.configureTestingModule({
            providers: [
                {
                    provide: ErgGenericDataService,
                    useValue: { streamMonitorBatteryLevel$: streamSpy },
                },
            ],
        });
        service = TestBed.inject(MonitorBatteryService);
    });

    it("should have no level before the first reading", (): void => {
        expect(service.level()).toBeUndefined();
    });

    it("should ignore zeros until there is a real reading", (): void => {
        batteryLevel.next(0);
        batteryLevel.next(0);
        expect(service.level()).toBeUndefined();

        batteryLevel.next(40);
        expect(service.level()).toBe(40);
    });

    it("should report 0 after a real reading", (): void => {
        batteryLevel.next(5);
        batteryLevel.next(0);

        expect(service.level()).toBe(0);
    });

    it("should keep the last level when the stream completes", (): void => {
        batteryLevel.next(60);
        batteryLevel.complete();

        expect(service.level()).toBe(60);
    });

    it("should share one subscription that stays open between readers", (): void => {
        batteryLevel.next(80);
        expect(service.level()).toBe(80);

        expect(TestBed.inject(MonitorBatteryService).level()).toBe(80);
        expect(streamSpy).toHaveBeenCalledTimes(1);
        expect(finalizeSpy).not.toHaveBeenCalled();
    });
});
