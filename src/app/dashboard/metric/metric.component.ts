import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    InputSignal,
    Signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { MatCard } from "@angular/material/card";
import { MatIcon } from "@angular/material/icon";
import { MatTooltip } from "@angular/material/tooltip";
import { map, startWith } from "rxjs";

import { Config, TileHeaderStyle } from "../../../common/common.interfaces";
import { ConfigManagerService } from "../../../common/services/config-manager.service";

export type MetricVariant = "normal" | "highlight" | "secondary";

@Component({
    selector: "app-metric",
    templateUrl: "./metric.component.html",
    styleUrls: ["./metric.component.scss"],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatCard, MatIcon, MatTooltip],
})
export class MetricComponent {
    // shown instead of the text label when Settings > Display > Tile labels is "Icons"
    readonly icon: InputSignal<string | undefined> = input();
    readonly title: InputSignal<string | undefined> = input();
    readonly unit: InputSignal<string | undefined> = input();
    readonly value: InputSignal<string | number> = input.required<string | number>();
    readonly variant: InputSignal<MetricVariant> = input<MetricVariant>("normal");

    readonly showIcon: Signal<boolean>;
    // "left|main|right" draws small side glyphs around the main icon (e.g. Stroke Length: ← rower →)
    readonly iconGlyphs: Signal<Array<string>> = computed((): Array<string> =>
        (this.icon() ?? "").split("|"),
    );
    // non-breaking space keeps the unit line's height when a tile has no unit
    readonly unitText: Signal<string> = computed((): string => this.unit() || "\u00a0");

    // estimated rendered width of the value in em (Roboto bold tabular digits ~0.57em, separators ~0.25em),
    // used by the stylesheet to shrink long values such as 10,000 or 1:23:45 to the tile width
    readonly valueWidthEm: Signal<number> = computed((): number =>
        Math.max(
            1,
            [...String(this.value()).trim()].reduce(
                (width: number, char: string): number =>
                    width + (/[0-9]/.test(char) ? 0.57 : /[.,: ]/.test(char) ? 0.25 : 0.62),
                0,
            ),
        ),
    );

    constructor() {
        const configManager = inject(ConfigManagerService);
        const tileHeader = toSignal(
            configManager.configChanged$.pipe(
                map((config: Config): TileHeaderStyle => config.display.general.tileHeader),
                startWith(configManager.getConfig().display.general.tileHeader),
            ),
            { requireSync: true },
        );
        this.showIcon = computed((): boolean => tileHeader() === "icon" && this.icon() !== undefined);
    }
}
