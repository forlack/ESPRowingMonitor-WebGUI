import { signal, WritableSignal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { MatDialog } from "@angular/material/dialog";
import { SwUpdate } from "@angular/service-worker";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Config } from "../../../../common/common.interfaces";
import { ConfigManagerService } from "../../../../common/services/config-manager.service";
import { FirmwareUpdateManagerService } from "../../../../common/services/ergometer/firmware-update-manager.service";
import { MonitorBatteryService } from "../../../../common/services/ergometer/monitor-battery.service";
import { createMockRowerSettings } from "../settings-dialog.test.helpers";

import { GeneralSettingsComponent } from "./general-settings.component";

describe("GeneralSettingsComponent battery level", (): void => {
    let fixture: ComponentFixture<GeneralSettingsComponent>;
    let batteryLevel: WritableSignal<number | undefined>;

    const createComponent = (): void => {
        fixture = TestBed.createComponent(GeneralSettingsComponent);
        fixture.componentRef.setInput("rowerSettings", createMockRowerSettings());
        fixture.componentRef.setInput("deviceInfo", {});
        fixture.componentRef.setInput("isConnected", true);
    };

    const getInfoText = (): string => fixture.nativeElement.querySelector(".erg-info").textContent;

    beforeEach(async (): Promise<void> => {
        batteryLevel = signal<number | undefined>(undefined);

        await TestBed.configureTestingModule({
            imports: [GeneralSettingsComponent],
            providers: [
                {
                    provide: ConfigManagerService,
                    useValue: { getGroup: vi.fn().mockReturnValue(new Config().general) },
                },
                { provide: SwUpdate, useValue: { isEnabled: false, checkForUpdate: vi.fn() } },
                { provide: MatDialog, useValue: { open: vi.fn() } },
                {
                    provide: FirmwareUpdateManagerService,
                    useValue: { openFirmwareSelector: vi.fn(), isUpdateAvailable: signal(undefined) },
                },
                { provide: MonitorBatteryService, useValue: { level: batteryLevel } },
            ],
        }).compileComponents();

        createComponent();
    });

    it("should be hidden without a reading", async (): Promise<void> => {
        await fixture.whenStable();

        expect(getInfoText()).not.toContain("Battery:");
    });

    it("should be shown, including 0%", async (): Promise<void> => {
        batteryLevel.set(80);
        await fixture.whenStable();
        expect(getInfoText()).toContain("Battery: 80%");

        batteryLevel.set(0);
        await fixture.whenStable();
        expect(getInfoText()).toContain("Battery: 0%");
    });

    it("should still be shown after settings is closed and reopened", async (): Promise<void> => {
        batteryLevel.set(80);
        await fixture.whenStable();
        fixture.destroy();

        createComponent();
        await fixture.whenStable();

        expect(getInfoText()).toContain("Battery: 80%");
    });
});
