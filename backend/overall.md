#### Datasets, Algorithms & Results

# What Algorithm Did We Use?
We trained **three different machine learning algorithms** for each disease prediction task and automatically selected the best-performing model based on evaluation metrics.

| Algorithm                     | Type                    | Description                        |
|------------------------------|-------------------------|-------------------------------------|
| Logistic Regression          | Linear Classifier       | Simple and interpretable model      |
| SVM (Support Vector Machine) | Kernel-based Classifier | Effective in high-dimensional space |
| DNN (Deep Neural Network)    | PyTorch Neural Network  | Captures complex patterns           |


# Why These 3?
- Logistic Regression is the baseline — fast, interpretable, works well when features have a linear relationship with the outcome. In medical settings, doctors trust it because you can explain every coefficient.

- SVM handles non-linear boundaries using kernel tricks. It performs well on small-to-medium datasets (like Heart with 297 rows, Parkinson with 195 rows) because it maximizes the margin between classes rather than just fitting the data.

- DNN learns complex non-linear patterns automatically. It shines on larger datasets and was built with BatchNorm, Dropout, early stopping, and class-imbalance handling via pos_weight + WeightedRandomSampler — making it production-ready. However, on very small datasets it can underperform simpler models.

# Results & Who Won
- Diabetes (768 samples)

Winner: SVM — ROC-AUC 0.8139, F1 0.65
DNN got higher val AUC (0.8653) but lower test AUC, meaning it slightly overfit the small 614-sample training set. SVM generalized better.

- Heart (297 samples)

Winner: Logistic Regression — ROC-AUC 0.9542, F1 0.90
Excellent results across the board. The dataset is small and nearly balanced (128 vs 109), which is exactly where LogReg thrives. DNN also got 0.9628 val AUC but LogReg edged it on test.

- Parkinson (195 samples)

Winner: SVM — ROC-AUC 0.9448, F1 0.84
Smallest dataset in the set (195 rows). SVM is ideal here — DNN needs more data to generalize and scored only 0.8931 AUC.

- Stroke (5110 samples, only ~5% positive)

Winner: Logistic Regression — ROC-AUC 0.8450, PR-AUC 0.2813, F1 0.24
The extreme imbalance (3889 vs 199 in training) makes this hard. 


All models traded precision for recall. LogReg with SMOTE gave the best balance. The low F1 (0.24) is expected for a 5% positive class — the ROC-AUC of 0.845 shows the model actually separates classes well, it's just hard to classify the boundary.


# Why DNN Didn't Win Despite Being More Powerful?
Three reasons: the datasets are small (195–768 rows for 3 of 4 diseases), neural networks need thousands of samples to outperform classical models. Logistic Regression and SVM are extremely competitive on tabular medical data below ~5k samples. The DNN would likely dominate if you had 10k+ records per disease.