import { inject, Injectable, Signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { skipWhile } from "rxjs";

import { ErgGenericDataService } from "./erg-generic-data.service";

/**
 * Single shared subscription to the monitor's battery level. Ending a subscription resets the
 * battery characteristic, so components must not open and close their own.
 */
@Injectable({
    providedIn: "root",
})
export class MonitorBatteryService {
    /**
     * Battery % or undefined when there is no reading. The firmware reports 0 when nothing is wired
     * to the battery pin, so 0 only counts as an empty battery after a non-zero reading.
     */
    readonly level: Signal<number | undefined> = toSignal(
        inject(ErgGenericDataService)
            .streamMonitorBatteryLevel$()
            .pipe(skipWhile((level: number): boolean => level === 0)),
    );
}
