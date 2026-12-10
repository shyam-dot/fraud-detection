export type ModelId = "logistic_regression" | "random_forest" | "xgboost";
export type Page =
  "Overview" | "Fraud detection" | "Model comparison" | "History";
export type Metric = {
  name: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
  pr_auc: number;
  confusion_matrix: number[][];
  test_rows: number;
};
export type Sample = {
  sample_id: string;
  amount: number;
  features: Record<string, number>;
};
export type Prediction = {
  id: string;
  status: string;
  prediction: number;
  fraud_probability: number;
  amount: number;
  model: string;
  model_name: string;
  created_at: string;
  row_number?: number;
  source?: string;
};
export type Dashboard = {
  total_analysed: number;
  legitimate: number;
  fraudulent: number;
  fraud_rate: number;
  flagged_amount: number;
  today_analysed: number;
  weekly_activity: { date: string; fraud: number; legitimate: number }[];
  model_usage: Record<string, number>;
  recent: {
    prediction: number;
    amount: number;
    model: string;
    created_at: string;
  }[];
};
export const MODEL_OPTIONS: [ModelId, string, string][] = [
  ["random_forest", "Random Forest", "Strong all-round detection"],
  ["xgboost", "XGBoost", "Gradient-boosted trees"],
  ["logistic_regression", "Logistic Regression", "Linear baseline"],
];
export const fmtMoney = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n);
export const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
export const dateLabel = (s: string) =>
  new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(s),
  );
