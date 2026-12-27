FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY CafeMenu.Api/CafeMenu.Api.csproj CafeMenu.Api/
RUN dotnet restore CafeMenu.Api/CafeMenu.Api.csproj

COPY CafeMenu.Api/ CafeMenu.Api/
RUN dotnet publish CafeMenu.Api/CafeMenu.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
RUN mkdir -p /var/lib/cafemenu/uploads

COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080
ENV Storage__UploadsPath=/var/lib/cafemenu/uploads
EXPOSE 8080

ENTRYPOINT ["dotnet", "CafeMenu.Api.dll"]

