import { ChangeDetectionStrategy, Component, computed, input, InputSignal, Signal } from "@angular/core";

import { ICalculatedMetrics } from "../../../common/common.interfaces";
import { MetricComponent } from "../metric/metric.component";

@Component({
    selector: "app-drag-factor-tile",
    template: `
        <app-metric
            [title]="label()"
            [icon]="icon()"
            variant="secondary"
            [value]="dragFactorK()"
        ></app-metric>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MetricComponent],
})
export class DragFactorTileComponent {
    readonly label: InputSignal<string> = input.required<string>();
    readonly icon: InputSignal<string | undefined> = input<string | undefined>();
    readonly rowingData: InputSignal<ICalculatedMetrics> = input.required<ICalculatedMetrics>();

    // show thousands with one decimal (17754 -> 17.8K) so the tile reads at a glance
    readonly dragFactorK: Signal<string> = computed((): string => {
        const dragFactor = this.rowingData().dragFactor;

        return dragFactor > 0 ? `${(dragFactor / 1000).toFixed(1)}K` : "--";
    });
}
