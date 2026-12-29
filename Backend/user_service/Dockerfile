
# Etape 1 : Construire l'application
FROM maven:3.9.9-eclipse-temurin-17 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN --mount=type=cache,id=medlinks-m2,target=/root/.m2,sharing=locked mvn -q clean package -DskipTests

# Etape 2 : Executer l'application
FROM eclipse-temurin:17-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8089

ENTRYPOINT ["java", "-jar", "app.jar"]
