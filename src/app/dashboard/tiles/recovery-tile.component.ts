import { DecimalPipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, input, InputSignal } from "@angular/core";

import { ICalculatedMetrics } from "../../../common/common.interfaces";
import { MetricComponent } from "../metric/metric.component";

@Component({
    selector: "app-recovery-tile",
    template: `
        <app-metric
            [title]="label()"
            [icon]="icon()"
            variant="secondary"
            [value]="
                rowingData().recoveryDuration > 0
                    ? ((rowingData().recoveryDuration | number: '1.1-1') ?? '--')
                    : '--'
            "
            unit="sec"
        ></app-metric>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MetricComponent, DecimalPipe],
})
export class RecoveryTileComponent {
    readonly label: InputSignal<string> = input.required<string>();
    readonly icon: InputSignal<string | undefined> = input<string | undefined>();
    readonly rowingData: InputSignal<ICalculatedMetrics> = input.required<ICalculatedMetrics>();
}
