import { ChangeDetectionStrategy, Component, computed, inject, Signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { MatIconButton } from "@angular/material/button";
import { MatIcon } from "@angular/material/icon";
import { MatToolbar } from "@angular/material/toolbar";
import { MatTooltip } from "@angular/material/tooltip";
import { interval, map } from "rxjs";

import { BleServiceFlag, BleServiceNames } from "../../../common/ble.interfaces";
import {
    Config,
    IDisplayGeneralConfig,
    IErgConnectionStatus,
    IRowerSettings,
    SessionState,
} from "../../../common/common.interfaces";
import { ConfigManagerService } from "../../../common/services/config-manager.service";
import { ErgConnectionService } from "../../../common/services/ergometer/erg-connection.service";
import { ErgSettingsService } from "../../../common/services/ergometer/erg-settings.service";
import { MonitorBatteryService } from "../../../common/services/ergometer/monitor-battery.service";
import { SessionManagerService } from "../../../common/services/session-manager.service";
import { BatteryLevelPipe } from "../../../common/utils/battery-level.pipe";
import { LogbookLauncherService } from "../../dialogs/logbook-dialog/logbook-launcher.service";
import { ConnectErgButtonComponent } from "../toolbar-buttons/connect-erg-button.component";
import { ConnectHeartRateButtonComponent } from "../toolbar-buttons/connect-heart-rate-button.component";
import { OpenSettingsButtonComponent } from "../toolbar-buttons/open-settings-button.component";

// battery % at or below which the toolbar shows the (orange) battery icon in "When low" mode
const LOW_BATTERY_LEVEL = 25;

@Component({
    selector: "app-settings-bar",
    templateUrl: "./settings-bar.component.html",
    styleUrls: ["./settings-bar.component.scss"],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatToolbar,
        MatIcon,
        MatTooltip,
        MatIconButton,
        BatteryLevelPipe,
        ConnectErgButtonComponent,
        ConnectHeartRateButtonComponent,
        OpenSettingsButtonComponent,
    ],
})
export class SettingsBarComponent {
    readonly BleServiceFlag: typeof BleServiceFlag = BleServiceFlag;
    readonly BleServiceNames: typeof BleServiceNames = BleServiceNames;

    readonly batteryLevel: Signal<number | undefined> = inject(MonitorBatteryService).level;

    readonly ergConnectionStatus: Signal<IErgConnectionStatus> = toSignal(
        this.ergConnectionService.connectionStatus$(),
        {
            requireSync: true,
        },
    );

    readonly sessionState: Signal<SessionState> = this.sessionManager.sessionState;

    // settings > Display > Toolbar
    readonly toolbarConfig: Signal<IDisplayGeneralConfig> = toSignal(
        inject(ConfigManagerService).configChanged$.pipe(
            map((config: Config): IDisplayGeneralConfig => config.display.general),
        ),
        { initialValue: inject(ConfigManagerService).getConfig().display.general },
    );
    readonly isBatteryLow: Signal<boolean> = computed((): boolean => {
        const level = this.batteryLevel();

        return level !== undefined && level <= LOW_BATTERY_LEVEL;
    });
    readonly showBattery: Signal<boolean> = computed(
        (): boolean =>
            this.ergConnectionStatus().status === "connected" &&
            this.batteryLevel() !== undefined &&
            (this.toolbarConfig().batteryIndicator === "always" || this.isBatteryLow()),
    );
    readonly settings: Signal<IRowerSettings> = this.ergSettingsService.rowerSettings;
    readonly timeOfDay: Signal<number> = toSignal(interval(1000).pipe(map((): number => Date.now())), {
        initialValue: Date.now(),
    });
    readonly timeOfDayText: Signal<string> = computed((): string =>
        this.timeFormatter.format(this.timeOfDay()),
    );

    private readonly timeFormatter: Intl.DateTimeFormat = new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        minute: "2-digit",
    });

    constructor(
        private sessionManager: SessionManagerService,
        private ergConnectionService: ErgConnectionService,
        private ergSettingsService: ErgSettingsService,
        private logbookLauncher: LogbookLauncherService,
    ) {}

    openLogbook(): void {
        this.logbookLauncher.open();
    }

    startSession(): void {
        this.sessionManager.start();
    }

    pauseSession(): void {
        this.sessionManager.pause();
    }

    addLap(): void {
        this.sessionManager.addLap();
    }

    stopSession(): void {
        this.sessionManager.stop();
    }
}
