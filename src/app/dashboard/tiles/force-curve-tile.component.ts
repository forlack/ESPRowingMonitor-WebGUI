import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    input,
    InputSignal,
    signal,
    Signal,
    viewChild,
    WritableSignal,
} from "@angular/core";
import { MatCard } from "@angular/material/card";
import {
    CategoryScale,
    ChartConfiguration,
    ChartOptions,
    Filler,
    Legend,
    LinearScale,
    LineController,
    LineElement,
    Point,
    PointElement,
    Title,
} from "chart.js";
import ChartDataLabels, { Context } from "chartjs-plugin-datalabels";
import { BaseChartDirective, provideCharts } from "ng2-charts";

import { ICalculatedMetrics, IDisplayConfig } from "../../../common/common.interfaces";
import { isKayakErgometer } from "../../../common/utils/utility.functions";

@Component({
    selector: "app-force-curve-tile",
    template: `
        <mat-card>
            <canvas
                baseChart
                height="100"
                [data]="handleForcesChart()"
                [options]="forceChartOptions()"
                type="line"
            ></canvas>
        </mat-card>
    `,
    styles: [
        `
            :host {
                display: block;
                height: 100%;
            }

            mat-card {
                height: 100%;
            }

            canvas {
                padding: 0.4em;
            }
        `,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatCard, BaseChartDirective],
    providers: [
        provideCharts({
            registerables: [
                LineController,
                LineElement,
                PointElement,
                LinearScale,
                CategoryScale,
                Filler,
                Title,
                Legend,
                ChartDataLabels,
            ],
        }),
    ],
})
export class ForceCurveTileComponent {
    readonly label: InputSignal<string> = input.required<string>();
    readonly icon: InputSignal<string | undefined> = input<string | undefined>();
    readonly rowingData: InputSignal<ICalculatedMetrics> = input.required<ICalculatedMetrics>();
    readonly displayConfig: InputSignal<IDisplayConfig> = input.required<IDisplayConfig>();
    readonly deviceName: InputSignal<string | undefined> = input<string | undefined>();

    readonly strokeSide: Signal<"A" | "B" | undefined> = computed((): "A" | "B" | undefined =>
        isKayakErgometer(this.deviceName())
            ? this.rowingData().strokeCount % 2 === 1
                ? "A"
                : "B"
            : undefined,
    );

    readonly handleForces: Signal<Array<number>> = computed(
        (): Array<number> => this.rowingData().handleForces,
    );
    readonly showPeakInTitle: Signal<boolean> = computed(
        (): boolean => this.displayConfig().forceCurve.showPeakForceInTitle,
    );
    readonly showGridLines: Signal<boolean> = computed(
        (): boolean => this.displayConfig().forceCurve.showGridLines,
    );
    readonly showAxisLabels: Signal<boolean> = computed(
        (): boolean => this.displayConfig().forceCurve.showAxisLabels,
    );

    // canvas colours cannot use CSS light-dark(), so pick them from the theme setting
    readonly themeColors: Signal<{
        text: string;
        dim: string;
        grid: string;
        line: string;
        fill: string;
    }> = computed((): { text: string; dim: string; grid: string; line: string; fill: string } =>
        this.displayConfig().general.theme === "light"
            ? {
                  text: "#1a1c1e",
                  dim: "#42474e",
                  grid: "#e1e4ea",
                  line: "#00639b",
                  fill: "rgba(0,99,155,0.25)",
              }
            : {
                  text: "#eef3f8",
                  dim: "#9fb0c0",
                  grid: "#2a3540",
                  line: "#97cbff",
                  fill: "rgba(151,203,255,0.16)",
              },
    );

    readonly forceChartOptions: Signal<ChartOptions<"line">> = computed((): ChartOptions<"line"> => {
        const shouldShowPeakInTitle = this.showPeakInTitle();
        const handleForcesData = this.handleForces();
        const shouldShowGridLines = this.showGridLines();
        const shouldShowAxisLabels = this.showAxisLabels();
        const tileLabel = this.label();
        const side = this.strokeSide();
        const sideLabel = side !== undefined ? ` (${side})` : "";
        const colors = this.themeColors();
        // chart text reads at arm's length: title/peak ~1.5x the tile labels, axis ticks ~1.1x
        const labelFont = {
            family: "Roboto, sans-serif",
            size: Math.round(this.labelPx() * 1.5),
            weight: 700 as const,
        };
        const tickFont = { family: "Roboto, sans-serif", size: Math.round(this.labelPx() * 1.1) };

        if (
            this._forceChartOptions.plugins?.legend?.title === undefined ||
            this._forceChartOptions.plugins?.datalabels === undefined ||
            this._forceChartOptions.scales?.y === undefined
        ) {
            return { ...this._forceChartOptions };
        }

        this._forceChartOptions.plugins.legend.title.color = colors.text;
        this._forceChartOptions.plugins.legend.title.font = labelFont;
        this._forceChartOptions.plugins.datalabels.color = colors.text;
        this._forceChartOptions.plugins.datalabels.font = labelFont;
        this._forceChartOptions.scales.y.grid = {
            display: shouldShowGridLines,
            color: colors.grid,
        };
        this._forceChartOptions.scales.y.border = {
            display: shouldShowAxisLabels || shouldShowGridLines,
        };
        this._forceChartOptions.scales.y.ticks = {
            display: shouldShowAxisLabels,
            color: colors.dim,
            font: tickFont,
        };

        if (handleForcesData.length === 0) {
            this._forceChartOptions.plugins.legend.title.display = true;
            this._forceChartOptions.plugins.legend.title.text = `${tileLabel}${sideLabel}`.toUpperCase();
            this._forceChartOptions.plugins.datalabels.display = false;

            return { ...this._forceChartOptions };
        }

        this._forceChartOptions.plugins.legend.title.display = shouldShowPeakInTitle;
        this._forceChartOptions.plugins.legend.title.text =
            `Peak: ${Math.round(Math.max(...handleForcesData))}N${sideLabel}`.toUpperCase();
        this._forceChartOptions.plugins.datalabels.display = shouldShowPeakInTitle
            ? false
            : (ctx: Context): boolean =>
                  Math.max(
                      ...(ctx.dataset.data as Array<Point>).map((point: Point): number => point.y ?? 0),
                  ) === (ctx.dataset.data[ctx.dataIndex] as Point).y;

        return { ...this._forceChartOptions };
    });

    readonly handleForcesChart: Signal<ChartConfiguration<"line">["data"]> = computed(
        (): ChartConfiguration<"line">["data"] => {
            const colors = this.themeColors();
            this._handleForcesChart.datasets[0].borderColor = colors.line;
            this._handleForcesChart.datasets[0].backgroundColor = colors.fill;
            this._handleForcesChart.datasets[0].data = this.handleForces().map(
                (currentForce: number, index: number): Point => ({
                    y: currentForce,
                    x: index,
                }),
            );

            return { ...this._handleForcesChart };
        },
    );

    private _forceChartOptions: ChartOptions<"line"> = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            datalabels: {
                anchor: "center",
                align: "top",
                offset: -2,
                formatter: (value: Point): string => `Peak: ${Math.round(value.y ?? 0)}`,
                display: (ctx: Context): boolean =>
                    Math.max(
                        ...(ctx.dataset.data as Array<Point>).map((point: Point): number => point.y ?? 0),
                    ) === (ctx.dataset.data[ctx.dataIndex] as Point).y,
                font: {
                    size: 16,
                },
                color: "#eef3f8",
            },
            legend: {
                title: {
                    display: true,
                    text: "Force Curve",
                    color: "#eef3f8",
                    font: {
                        size: 32,
                    },
                    padding: {},
                },
                labels: {
                    boxWidth: 0,
                    font: {
                        size: 0,
                    },
                },
            },
        },
        scales: {
            x: {
                type: "linear",
                display: false,
                ticks: { stepSize: 1 },
            },
            y: {
                ticks: { color: "#9fb0c0" },
            },
        },
        animations: {
            tension: {
                duration: 200,
                easing: "linear",
            },
            y: {
                duration: 200,
                easing: "linear",
            },
            x: {
                duration: 200,
                easing: "linear",
            },
        },
    };

    private _handleForcesChart: ChartConfiguration<"line">["data"] = {
        datasets: [
            {
                fill: true,
                label: "",
                data: [],
                borderColor: "#97cbff",
                backgroundColor: "rgba(151,203,255,0.16)",
                pointRadius: 0,
            },
        ],
    };

    private readonly chartDirective: Signal<BaseChartDirective | undefined> = viewChild(BaseChartDirective);

    // the chart draws its own title on the canvas, so copy the px size of the other tiles' labels
    private readonly labelPx: WritableSignal<number> = signal(12);

    constructor() {
        const host = inject(ElementRef<HTMLElement>);
        const destroyRef = inject(DestroyRef);

        afterNextRender((): void => {
            const syncLabelSize = (): void => {
                const label = document.querySelector("app-metric .title");
                if (label !== null) {
                    this.labelPx.set(Math.round(parseFloat(getComputedStyle(label).fontSize)));
                }
            };
            const observer = new ResizeObserver(syncLabelSize);
            observer.observe(host.nativeElement as HTMLElement);
            syncLabelSize();
            destroyRef.onDestroy((): void => observer.disconnect());
        });

        effect((): void => {
            this.displayConfig();
            this.chartDirective()?.chart?.resize();
        });
    }
}
