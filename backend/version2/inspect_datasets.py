import pandas as pd

# dataset paths
diabetes_path = "DATASET/diabetes.csv"
heart_path = "DATASET/heart_cleveland_upload.csv"
stroke_path = "DATASET/healthcare-dataset-stroke-data.csv"
parkinson_path = "DATASET/parkinsons.data"


def inspect_dataset(name, path):
    print("\n==============================")
    print(f"Dataset: {name}")
    print("==============================")

    df = pd.read_csv(path)

    print("\nColumns:")
    print(df.columns.tolist())

    print("\nFirst 5 rows:")
    print(df.head())

    print("\nShape (rows, columns):")
    print(df.shape)


# Inspect all datasets
inspect_dataset("Diabetes", diabetes_path)
inspect_dataset("Heart Disease", heart_path)
inspect_dataset("Stroke", stroke_path)
inspect_dataset("Parkinson", parkinson_path)