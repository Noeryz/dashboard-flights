"""Compare the browser verified_analysis export with Phase 3/3B source artifacts."""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
EXPORTED = ROOT / "public" / "data" / "verified_analysis.json"


def main() -> None:
    exported = json.loads(EXPORTED.read_text(encoding="utf-8"))
    profiles = pd.read_csv(ROOT / "analysis" / "phase3b" / "clustering" / "cluster_profile_detailed.csv")
    assignments = pd.read_csv(ROOT / "analysis" / "phase3b" / "clustering" / "cluster_silhouette_detailed.csv")
    correlations = pd.read_csv(ROOT / "analysis" / "phase3b" / "correlation" / "correlation_verified.csv")
    k_metrics = pd.read_csv(ROOT / "analysis" / "phase3" / "clustering" / "clustering_metrics.csv")

    assert exported["clustering"]["route_count"] == 6975
    assert len(exported["clustering"]["assignments"]) == len(assignments) == 6975
    assert len(exported["clustering"]["profiles"]) == len(profiles) == 2
    assert len(exported["correlation"]["rows"]) == len(correlations) == 5
    assert len(exported["clustering"]["k_evaluation"]) == len(k_metrics) == 5

    source_assignments = {
        (row.ORIGIN, row.DEST): (int(row.cluster_id), float(row.silhouette))
        for row in assignments.itertuples()
    }
    exported_assignments = {
        (row["origin"], row["destination"]): (row["cluster"], row["silhouette"])
        for row in exported["clustering"]["assignments"]
    }
    assert source_assignments == exported_assignments

    feature_columns = {
        "total_flights": "total_flights_mean",
        "delay_rate": "delay_rate_mean",
        "cancel_rate": "cancel_rate_mean",
        "average_delay_duration": "average_delay_duration_mean",
        "load_factor": "load_factor_mean",
    }
    for index, profile in enumerate(exported["clustering"]["profiles"]):
        source = profiles.iloc[index]
        assert profile["route_count"] == int(source["route_count"])
        for feature, source_column in feature_columns.items():
            assert abs(profile["features"][feature]["mean"] - float(source[source_column])) < 1e-12

    for index, row in enumerate(exported["correlation"]["rows"]):
        source = correlations.iloc[index]
        assert row["n"] == int(source["N"])
        assert abs(row["pearson"] - float(source["pearson"])) < 1e-12
        assert abs(row["spearman"] - float(source["spearman"])) < 1e-12
        assert abs(row["kendall_tau_b"] - float(source["kendall_tau_b"])) < 1e-12
        assert abs(row["pearson_ci95"][0] - float(source["pearson_ci95_low"])) < 1e-12
        assert abs(row["pearson_ci95"][1] - float(source["pearson_ci95_high"])) < 1e-12

    print("Phase 4B data integrity assertions passed.")
    print("6975 assignments, 2 profiles, 5 correlations, 5 K evaluations.")


if __name__ == "__main__":
    main()
