import { DestroyRef, inject, Injectable } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { MatDialog } from "@angular/material/dialog";
import { combineLatest, take } from "rxjs";

import { ILogbookDialogData, ISessionSummary } from "../../../common/common.interfaces";
import { DataRecorderService } from "../../../common/services/data-recorder.service";
import { IntervalsIcuService } from "../../../common/services/intervals-icu.service";
import { UtilsService } from "../../../common/services/utils.service";

import { LogbookDialogComponent } from "./logbook-dialog.component";

/**
 * Opens the logbook dialog with the stored session summaries. Shared by the toolbar
 * button (optional, Settings > Display > Toolbar) and the Logbook button in Settings.
 */
@Injectable({
    providedIn: "root",
})
export class LogbookLauncherService {
    private readonly dataRecorder: DataRecorderService = inject(DataRecorderService);
    private readonly intervalsIcuService: IntervalsIcuService = inject(IntervalsIcuService);
    private readonly utils: UtilsService = inject(UtilsService);
    private readonly dialog: MatDialog = inject(MatDialog);
    private readonly destroyRef: DestroyRef = inject(DestroyRef);

    open(): void {
        this.utils.mainSpinner().open();
        combineLatest([
            this.dataRecorder.getSessionSummaries$(),
            this.intervalsIcuService.getUploadedSessionIds$(),
        ])
            .pipe(take(1), takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: ([summaries, uploadedSessionIds]: [Array<ISessionSummary>, Array<number>]): void => {
                    this.utils.mainSpinner().close();
                    const dialogData: ILogbookDialogData = { summaries, uploadedSessionIds };
                    this.dialog.open(LogbookDialogComponent, {
                        autoFocus: false,
                        data: dialogData,
                        maxWidth: "95vw",
                        maxHeight: "95vh",
                    });
                },
                error: (error: unknown): void => {
                    this.utils.mainSpinner().close();
                    console.error("Failed to load session summaries for logbook:", error);
                },
            });
    }
}
