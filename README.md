# Cognitive and Physical Workload Monitoring for First Responders

This project is a user interface prototype designed to monitor cognitive workload powered by an artificial intelligence process. The tool targets two main user groups. First, it is intended to help essential workers, such as nurses, track their stress levels during work shifts. It provides managers with a clear overview of team workload. The application presents relevant information that can support decision-making to, for example, optimize schedules.

On the other side, the tool serves as a flexible and powerful visualization platform for researchers. It is capable of communicating with different models and with multiple types of input data. This allows to easily integrate new algorithms and compare their outputs effectively.

The stress assessment process used in this project is hybrid: it combines machine learning, to analyze physiological data as time series, with machine reasoning that uses personal characteristics. The application is therefore capable of communicating with these kinds of models, such as the existing one provided by the Biometric Technologies Laboratory at the University of Calgary, and displays their results.

In this prototype, data acquisition is simulated. User profiles and measurements are imported from CSV files. Once the data is imported, the user can access a detailed analysis of each individual's signals through visual charts and launch a cognitive workload assessment. The application is built with Vue.js, and its behavior can be configured before startup to fit various use cases. One of the main focus of this work is optimizing the user interface to offer a clear and intuitive user experience.


# Repository Structure

Directories : 
- *measures*: Contains the sample CSV files
- *prediction-server*: Python backend for stress level estimation
- *workload-monitoring-app*: Front-end application directory

Instructions to run the prediction server and the front-end interface are in their respective directories
