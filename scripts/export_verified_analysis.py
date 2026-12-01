"""Export compact browser-safe JSON from verified Phase 3/3B artifacts."""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "data" / "verified_analysis.json"


def read_csv(relative: str) -> pd.DataFrame:
    return pd.read_csv(ROOT / relative, low_memory=False)


def main() -> dict:
    evidence = json.loads(
        (ROOT / "analysis" / "phase3" / "clustering" / "clustering_evidence.json").read_text(encoding="utf-8")
    )
    profiles = read_csv("analysis/phase3b/clustering/cluster_profile_detailed.csv")
    assignments = read_csv("analysis/phase3b/clustering/cluster_silhouette_detailed.csv")
    k_metrics = read_csv("analysis/phase3/clustering/clustering_metrics.csv")
    sensitivity = read_csv("analysis/phase3b/clustering/clustering_sensitivity.csv")
    correlation = read_csv("analysis/phase3b/correlation/correlation_verified.csv")
    temporal_full = json.loads(
        (ROOT / "analysis" / "phase3b" / "temporal" / "temporal_full_validation.json").read_text(encoding="utf-8")
    )
    classification = read_csv("analysis/phase3b/classification/classification_final_comparison.csv")
    k2_row = k_metrics.loc[k_metrics["k"].eq(2)].iloc[0]
    h1_reference = temporal_full["phase3_reference"]["H1"]
    h2_reference = temporal_full["phase3_reference"]["H2"]

    cluster_names = {
        0: "Rute sibuk dan relatif stabil",
        1: "Rute sepi dengan gangguan lebih sering",
    }
    cluster1_profile = profiles.loc[profiles["cluster_id"].eq(1)].iloc[0]
    cluster_profiles = []
    for _, row in profiles.iterrows():
        cluster_id = int(row["cluster_id"])
        cluster_profiles.append({
            "id": cluster_id,
            "name": cluster_names[cluster_id],
            "route_count": int(row["route_count"]),
            "route_share": float(row["route_share"]),
            "features": {
                "total_flights": {
                    "mean": float(row["total_flights_mean"]),
                    "median": float(row["total_flights_median"]),
                    "std": float(row["total_flights_std"]),
                    "q1": float(row["total_flights_q25"]),
                    "q3": float(row["total_flights_q75"]),
                },
                "delay_rate": {
                    "mean": float(row["delay_rate_mean"]),
                    "median": float(row["delay_rate_median"]),
                    "std": float(row["delay_rate_std"]),
                    "q1": float(row["delay_rate_q25"]),
                    "q3": float(row["delay_rate_q75"]),
                },
                "cancel_rate": {
                    "mean": float(row["cancel_rate_mean"]),
                    "median": float(row["cancel_rate_median"]),
                    "std": float(row["cancel_rate_std"]),
                    "q1": float(row["cancel_rate_q25"]),
                    "q3": float(row["cancel_rate_q75"]),
                },
                "average_delay_duration": {
                    "mean": float(row["average_delay_duration_mean"]),
                    "median": float(row["average_delay_duration_median"]),
                    "std": float(row["average_delay_duration_std"]),
                    "q1": float(row["average_delay_duration_q25"]),
                    "q3": float(row["average_delay_duration_q75"]),
                },
                "load_factor": {
                    "mean": float(row["load_factor_mean"]),
                    "median": float(row["load_factor_median"]),
                    "std": float(row["load_factor_std"]),
                    "q1": float(row["load_factor_q25"]),
                    "q3": float(row["load_factor_q75"]),
                },
            },
            "silhouette_mean": float(row["silhouette_mean"]),
            "silhouette_median": float(row["silhouette_median"]),
        })

    route_assignments = [
        {
            "origin": str(row["ORIGIN"]),
            "destination": str(row["DEST"]),
            "cluster": int(row["cluster_id"]),
            "silhouette": float(row["silhouette"]),
        }
        for _, row in assignments.sort_values(["cluster_id", "ORIGIN", "DEST"]).iterrows()
    ]

    correlation_rows = []
    for _, row in correlation.iterrows():
        correlation_rows.append({
            "left": str(row["left"]),
            "right": str(row["right"]),
            "n": int(row["N"]),
            "missing_pairwise": int(row["missing_values_pairwise"]),
            "pearson": float(row["pearson"]),
            "pearson_p_value": float(row["pearson_p_value"]),
            "pearson_ci95": [float(row["pearson_ci95_low"]), float(row["pearson_ci95_high"])],
            "spearman": float(row["spearman"]),
            "spearman_p_value": float(row["spearman_p_value"]),
            "kendall_tau_b": float(row["kendall_tau_b"]),
            "kendall_p_value": float(row["kendall_p_value"]),
            "kendall_n": int(row["kendall_N"]),
        })

    result = {
        "metadata": {
            "title": "Hasil Analisis Terverifikasi",
            "source_period": "2024-01 to 2025-12",
            "fixed_model": True,
            "classification_status": "not suitable for operational prediction",
            "generated_from": [
                "analysis/phase3b/clustering/",
                "analysis/phase3b/correlation/",
                "analysis/phase3b/temporal/",
                "analysis/phase3b/classification/",
            ],
        },
        "clustering": {
            "method": "K-Means",
            "unit": "Origin-Destination route",
            "k": 2,
            "route_count": int(evidence["row_count"]),
            "silhouette_overall": float(k2_row["silhouette_score"]),
            "annual_silhouette": {
                "2024": float(evidence["stability"]["2024"]["silhouette"]),
                "2025": float(evidence["stability"]["2025"]["silhouette"]),
            },
            "profiles": cluster_profiles,
            "k_evaluation": [
                {
                    "k": int(row["k"]),
                    "inertia": float(row["inertia"]),
                    "silhouette": float(row["silhouette_score"]),
                    "smallest_cluster": int(row["smallest_cluster"]),
                    "largest_cluster": int(row["largest_cluster"]),
                }
                for _, row in k_metrics.iterrows()
            ],
            "sensitivity": [
                {
                    "k": int(row["k"]),
                    "inertia": float(row["inertia"]),
                    "silhouette": float(row["silhouette"]),
                    "smallest_cluster": int(row["smallest_cluster"]),
                    "largest_cluster": int(row["largest_cluster"]),
                }
                for _, row in sensitivity.iterrows()
            ],
            "assignments": route_assignments,
            "limitations": [
                f"Silhouette mean Cluster 1 is {cluster1_profile['silhouette_mean']:.4f}, so boundary separation is limited.",
                "PCA is used for visualization only.",
                "Annual models show broad stability but not formal route-to-route assignment continuity.",
            ],
        },
        "correlation": {
            "unit": "carrier-route-month",
            "period": "2024-01 to 2025-12",
            "rows": correlation_rows,
        },
        "temporal_h1": {
            "status": "approved with limitations",
            "hypothesis": "Volume penerbangan terjadwal bulan sebelumnya berasosiasi secara temporal dengan delay rate bulan berikutnya.",
            "odds_ratio": float(temporal_full["h1"]["phase3_odds_ratio"]),
            "confidence_interval": [
                float(temporal_full["phase3_reference"]["H1"]["confidence_interval"][0]),
                float(temporal_full["phase3_reference"]["H1"]["confidence_interval"][1]),
            ],
            "adjusted_p_value": float(temporal_full["phase3_reference"]["H1"]["adjusted_p_value"]),
            "placebo_p_value": float(temporal_full["h1"]["placebo_p_value"]),
            "reference_rows": int(h1_reference["observations"]),
            "reference_entities": int(h1_reference["carrier_route_entities"]),
            "reference_period_count": int(h1_reference["year_month_periods"]),
            "full_panel_row_count": int(temporal_full["full_panel_row_count"]),
            "full_panel_entities": int(temporal_full["full_panel_entities"]),
            "limitation": "Placebo evidence is from a 500 carrier-route subset, not a full-panel validation.",
        },
        "temporal_h2": {
            "status": "not robust",
            "reason": f"Future-exposure placebo p-value is {h2_reference['placebo_p_value']:.7f}.",
        },
        "classification": {
            "status": "not suitable for operational prediction",
            "threshold_percentage_points": 15,
            "main": [
                {
                    "model": str(row["model"]),
                    "precision": float(row["test_precision"]),
                    "recall": float(row["test_recall"]),
                    "f1": float(row["test_f1"]),
                    "pr_auc": float(row["test_pr_auc"]),
                    "roc_auc": float(row["test_roc_auc"]),
                }
                for _, row in classification[classification["analysis"].eq("main")].iterrows()
            ],
            "sensitivity": [
                {
                    "model": str(row["model"]),
                    "precision": float(row["test_precision"]),
                    "recall": float(row["test_recall"]),
                    "f1": float(row["test_f1"]),
                    "pr_auc": float(row["test_pr_auc"]),
                    "roc_auc": float(row["test_roc_auc"]),
                }
                for _, row in classification[classification["analysis"].eq("sensitivity")].iterrows()
            ],
            "caveat": (
                f"Main Random Forest recall is "
                f"{float(classification[(classification['analysis']=='main') & (classification['model']=='random_forest')]['test_recall'].iloc[0]) * 100:.2f}% "
                "after validation thresholding. Sensitivity includes low-volume routes."
            ),
        },
        "causal": {
            "status": "not suitable for causal inference",
            "message": "MAX 9/DiD is exploratory and not approved as a causal estimate.",
        },
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "output": str(OUTPUT.relative_to(ROOT)).replace("\\", "/"),
        "bytes": OUTPUT.stat().st_size,
        "cluster_routes": len(route_assignments),
        "correlation_pairs": len(correlation_rows),
    }, ensure_ascii=False, indent=2))
    return result


if __name__ == "__main__":
    main()
