FROM python:3.12-slim

WORKDIR /app

# Install system dependencies for Android build
RUN apt-get update && apt-get install -y \
    openjdk-17-jdk \
    wget \
    curl \
    unzip \
    git \
    zip \
    && rm -rf /var/lib/apt/lists/*

# Set environment variables
ENV ANDROID_HOME=/opt/android-sdk
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/platform-tools
ENV APPFORGE_ENCRYPTION_KEY=change-me-in-production
ENV SECRET_KEY=change-me-in-production
ENV DATABASE_URL=postgresql://appforge:appforge@postgres:5432/appforge
ENV REDIS_URL=redis://redis:6379/0
ENV ALLOWED_ORIGINS=http://localhost:3000,http://appforge.localhost

# Install Android SDK command-line tools
RUN mkdir -p /opt/android-sdk/cmdline-tools && \
    cd /opt/android-sdk/cmdline-tools && \
    wget -q https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o cmdline-tools.zip && \
    unzip -q cmdline-tools.zip -d cmdline-tools && \
    mv cmdline-tools/cmdline-tools/* cmdline-tools/ && \
    rm -rf cmdline-tools/cmdline-tools cmdline-tools.zip && \
    yes | sdkmanager --licenses && \
    sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create directories
RUN mkdir -p /app/workspace /app/uploads /app/builds /app/snapshots /app/qa_reports

# Expose port
EXPOSE 8000

# Start command
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
