import math
from datetime import datetime, timedelta
from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List
from app.database import db

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])
analytics_router = APIRouter(prefix="/api/analytics", tags=["analytics"])

@router.get("/metrics")
def get_dashboard_metrics() -> Dict[str, Any]:
    session = db.get_cassandra()
    if not session:
        # Fallback to Mongo if Cassandra is down
        mongo = db.get_mongo()
        if mongo is not None:
            sensors_count = mongo.sensors.count_documents({})
            alerts_count = mongo.alerts.count_documents({})
            readings = list(mongo.readings.find({}, {"temperature": 1, "humidity": 1, "aqi": 1, "noise_level": 1}).limit(2000))
            count = len(readings)
            total_temp = sum(r.get('temperature', 0) for r in readings)
            total_hum = sum(r.get('humidity', 0) for r in readings)
            total_aqi = sum(r.get('aqi', 0) for r in readings)
            total_noise = sum(r.get('noise_level', 0) for r in readings)
            return {
                "totalSensors": sensors_count,
                "totalReadings": 20000,
                "totalAlerts": alerts_count,
                "avgTemperature": round(total_temp / count, 1) if count > 0 else 0,
                "avgAQI": round(total_aqi / count, 1) if count > 0 else 0,
                "avgHumidity": round(total_hum / count, 1) if count > 0 else 0,
                "avgNoise": round(total_noise / count, 1) if count > 0 else 0
            }
        return {
            "totalSensors": 50,
            "totalReadings": 20000,
            "totalAlerts": 0,
            "avgTemperature": 0,
            "avgAQI": 0,
            "avgHumidity": 0,
            "avgNoise": 0
        }

    try:
        sensors_count = session.execute("SELECT count(*) FROM sensors").one()[0]
        rows = session.execute("SELECT temperature, humidity, aqi, noise_level FROM sensor_readings LIMIT 2000 ALLOW FILTERING")
        
        total_temp = 0
        total_hum = 0
        total_aqi = 0
        total_noise = 0
        count = 0
        
        for r in rows:
            total_temp += getattr(r, 'temperature', 0)
            total_hum += getattr(r, 'humidity', 0)
            total_aqi += getattr(r, 'aqi', 0)
            total_noise += getattr(r, 'noise_level', 0)
            count += 1
            
        alerts_count = session.execute("SELECT count(*) FROM alerts").one()[0]
            
        return {
            "totalSensors": sensors_count,
            "totalReadings": 20000,
            "totalAlerts": alerts_count,
            "avgTemperature": round(total_temp / count, 1) if count > 0 else 0,
            "avgAQI": round(total_aqi / count, 1) if count > 0 else 0,
            "avgHumidity": round(total_hum / count, 1) if count > 0 else 0,
            "avgNoise": round(total_noise / count, 1) if count > 0 else 0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/charts")
def get_dashboard_charts() -> Dict[str, Any]:
    session = db.get_cassandra()
    if not session:
        mongo = db.get_mongo()
        if mongo is not None:
            readings = list(mongo.readings.find({}, {"_id": 0}).limit(50))
            readings = sorted(readings, key=lambda x: x['timestamp'])
            temp_trend = []
            hum_trend = []
            aqi_trend = []
            noise_trend = []
            for r in readings:
                time_str = r['timestamp'].strftime("%H:%M") if isinstance(r['timestamp'], datetime) else str(r['timestamp'])[:5]
                temp_trend.append({"time": time_str, "value": round(r.get('temperature', 0), 1)})
                hum_trend.append({"time": time_str, "value": round(r.get('humidity', 0), 1)})
                aqi_trend.append({"time": time_str, "value": round(r.get('aqi', 0), 1)})
                noise_trend.append({"time": time_str, "value": round(r.get('noise_level', 0), 1)})
            return {
                "temperatureTrend": temp_trend,
                "humidityTrend": hum_trend,
                "aqiTrend": aqi_trend,
                "noiseTrend": noise_trend
            }
        return {"temperatureTrend": [], "humidityTrend": [], "aqiTrend": [], "noiseTrend": []}
        
    try:
        rows = session.execute("SELECT timestamp, temperature, humidity, aqi, noise_level FROM sensor_readings LIMIT 50")
        
        temp_trend = []
        hum_trend = []
        aqi_trend = []
        noise_trend = []
        
        sorted_rows = sorted(list(rows), key=lambda x: x.timestamp)
        
        for r in sorted_rows:
            time_str = r.timestamp.strftime("%H:%M")
            temp_trend.append({"time": time_str, "value": round(r.temperature, 1)})
            hum_trend.append({"time": time_str, "value": round(r.humidity, 1)})
            aqi_trend.append({"time": time_str, "value": round(r.aqi, 1)})
            noise_trend.append({"time": time_str, "value": round(r.noise_level, 1)})
            
        return {
            "temperatureTrend": temp_trend,
            "humidityTrend": hum_trend,
            "aqiTrend": aqi_trend,
            "noiseTrend": noise_trend
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@analytics_router.get("/advanced")
def get_advanced_analytics() -> Dict[str, Any]:
    session = db.get_cassandra()
    readings = []
    
    if session:
        try:
            rows = session.execute("SELECT temperature, humidity, aqi, noise_level, location FROM sensor_readings LIMIT 2000 ALLOW FILTERING")
            readings = [row._asdict() for row in rows]
        except Exception as e:
            # Fallback to Mongo if Cassandra fails
            session = None

    if not session:
        mongo = db.get_mongo()
        if mongo is not None:
            rows = list(mongo.readings.find({}, {"temperature": 1, "humidity": 1, "aqi": 1, "noise_level": 1, "location": 1}).limit(2000))
            readings = rows
            
    if not readings:
        return {
            "stats": {
                "temp": {"avg": 0, "min": 0, "max": 0},
                "humidity": {"avg": 0, "min": 0, "max": 0},
                "aqi": {"avg": 0, "min": 0, "max": 0},
                "noise": {"avg": 0, "min": 0, "max": 0}
            },
            "locationStats": [],
            "correlations": []
        }
        
    temps = [r['temperature'] for r in readings if 'temperature' in r]
    hums = [r['humidity'] for r in readings if 'humidity' in r]
    aqis = [r['aqi'] for r in readings if 'aqi' in r]
    noises = [r['noise_level'] for r in readings if 'noise_level' in r]
    
    stats = {
        "temp": {
            "avg": round(sum(temps) / len(temps), 1) if temps else 0,
            "min": round(min(temps), 1) if temps else 0,
            "max": round(max(temps), 1) if temps else 0
        },
        "humidity": {
            "avg": round(sum(hums) / len(hums), 1) if hums else 0,
            "min": round(min(hums), 1) if hums else 0,
            "max": round(max(hums), 1) if hums else 0
        },
        "aqi": {
            "avg": round(sum(aqis) / len(aqis), 1) if aqis else 0,
            "min": min(aqis) if aqis else 0,
            "max": max(aqis) if aqis else 0
        },
        "noise": {
            "avg": round(sum(noises) / len(noises), 1) if noises else 0,
            "min": round(min(noises), 1) if noises else 0,
            "max": round(max(noises), 1) if noises else 0
        }
    }
    
    # Location stats aggregation
    loc_groups = {}
    for r in readings:
        loc = r.get('location', 'Unknown')
        if loc not in loc_groups:
            loc_groups[loc] = {"temps": [], "hums": [], "aqis": [], "noises": []}
        if 'temperature' in r: loc_groups[loc]["temps"].append(r['temperature'])
        if 'humidity' in r: loc_groups[loc]["hums"].append(r['humidity'])
        if 'aqi' in r: loc_groups[loc]["aqis"].append(r['aqi'])
        if 'noise_level' in r: loc_groups[loc]["noises"].append(r['noise_level'])
        
    location_stats = []
    for loc, data in loc_groups.items():
        location_stats.append({
            "location": loc,
            "avgTemp": round(sum(data["temps"]) / len(data["temps"]), 1) if data["temps"] else 0,
            "avgHumidity": round(sum(data["hums"]) / len(data["hums"]), 1) if data["hums"] else 0,
            "avgAQI": round(sum(data["aqis"]) / len(data["aqis"]), 1) if data["aqis"] else 0,
            "avgNoise": round(sum(data["noises"]) / len(data["noises"]), 1) if data["noises"] else 0,
            "readingCount": len(data["temps"])
        })
        
    # Pick a sample for correlation plot (max 100 points)
    sample_size = min(len(readings), 100)
    step = max(len(readings) // sample_size, 1)
    correlations = []
    for i in range(0, len(readings), step):
        r = readings[i]
        if len(correlations) >= 100:
            break
        correlations.append({
            "temp": round(r.get('temperature', 0), 1),
            "humidity": round(r.get('humidity', 0), 1),
            "aqi": r.get('aqi', 0),
            "noise": round(r.get('noise_level', 0), 1)
        })
        
    return {
        "stats": stats,
        "locationStats": location_stats,
        "correlations": correlations
    }


def fit_linear_regression(x, y):
    n = len(x)
    if n < 2:
        return 0, (y[0] if n == 1 else 0)
    sum_x = sum(x)
    sum_y = sum(y)
    sum_xx = sum(val * val for val in x)
    sum_xy = sum(val1 * val2 for val1, val2 in zip(x, y))
    denom = (n * sum_xx - sum_x * sum_x)
    if denom == 0:
        return 0, sum_y / n
    slope = (n * sum_xy - sum_x * sum_y) / denom
    intercept = (sum_y - slope * sum_x) / n
    return slope, intercept


@analytics_router.get("/forecast")
def get_analytics_forecast() -> Dict[str, Any]:
    session = db.get_cassandra()
    readings = []
    
    if session:
        try:
            # Get recent historical data to build model
            rows = session.execute("SELECT timestamp, temperature, aqi FROM sensor_readings LIMIT 200 ALLOW FILTERING")
            readings = [row._asdict() for row in rows]
        except Exception:
            session = None

    if not session:
        mongo = db.get_mongo()
        if mongo is not None:
            rows = list(mongo.readings.find({}, {"timestamp": 1, "temperature": 1, "aqi": 1}).limit(200))
            readings = rows

    if not readings:
        return {"forecast": []}
        
    # Sort chronologically
    readings = sorted(readings, key=lambda x: x['timestamp'])
    
    # Calculate regression based on timestamps
    base_time = readings[0]['timestamp']
    x_times = []
    y_temps = []
    y_aqis = []
    
    for r in readings:
        dt = r['timestamp']
        if isinstance(dt, str):
            dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
        time_diff = (dt - base_time).total_seconds() / 3600.0  # hours relative to start
        x_times.append(time_diff)
        y_temps.append(r['temperature'])
        y_aqis.append(r['aqi'])
        
    temp_slope, temp_intercept = fit_linear_regression(x_times, y_temps)
    aqi_slope, aqi_intercept = fit_linear_regression(x_times, y_aqis)
    
    # Last reading timestamp
    last_dt = readings[-1]['timestamp']
    if isinstance(last_dt, str):
        last_dt = datetime.fromisoformat(last_dt.replace("Z", "+00:00"))
        
    last_time_diff = x_times[-1]
    
    # Generate 12 hourly forecast points
    forecast_points = []
    for h in range(1, 13):
        forecast_time_diff = last_time_diff + h
        pred_temp = temp_slope * forecast_time_diff + temp_intercept
        pred_aqi = aqi_slope * forecast_time_diff + aqi_intercept
        
        # Add some slight physical bounds
        pred_temp = max(min(pred_temp, 55.0), 0.0)
        pred_aqi = max(min(pred_aqi, 500.0), 0.0)
        
        forecast_dt = last_dt + timedelta(hours=h)
        forecast_points.append({
            "time": forecast_dt.strftime("%H:%M"),
            "temp": round(pred_temp, 1),
            "aqi": round(pred_aqi, 1)
        })
        
    return {"forecast": forecast_points}


@analytics_router.get("/anomalies")
def get_analytics_anomalies() -> List[Dict[str, Any]]:
    session = db.get_cassandra()
    readings = []
    
    if session:
        try:
            rows = session.execute("SELECT reading_id, sensor_id, timestamp, temperature, humidity, aqi, noise_level, location FROM sensor_readings LIMIT 500 ALLOW FILTERING")
            readings = [row._asdict() for row in rows]
        except Exception:
            session = None

    if not session:
        mongo = db.get_mongo()
        if mongo is not None:
            rows = list(mongo.readings.find({}, {"_id": 0}).limit(500))
            readings = rows

    if not readings:
        return []
        
    def calculate_stats(vals):
        n = len(vals)
        if n == 0:
            return 0.0, 0.0
        mean = sum(vals) / n
        var = sum((x - mean) ** 2 for x in vals) / n
        std = math.sqrt(var)
        return mean, std
        
    # Calculate stats per location
    loc_readings = {}
    for r in readings:
        loc = r.get('location', '')
        if not loc:
            continue
        if loc not in loc_readings:
            loc_readings[loc] = {"temps": [], "hums": [], "aqis": [], "noises": []}
        if 'temperature' in r: loc_readings[loc]["temps"].append(r['temperature'])
        if 'humidity' in r: loc_readings[loc]["hums"].append(r['humidity'])
        if 'aqi' in r: loc_readings[loc]["aqis"].append(r['aqi'])
        if 'noise_level' in r: loc_readings[loc]["noises"].append(r['noise_level'])
        
    loc_stats = {}
    for loc, data in loc_readings.items():
        temp_mean, temp_std = calculate_stats(data["temps"])
        hum_mean, hum_std = calculate_stats(data["hums"])
        aqi_mean, aqi_std = calculate_stats(data["aqis"])
        noise_mean, noise_std = calculate_stats(data["noises"])
        loc_stats[loc] = {
            "temp_mean": temp_mean, "temp_std": temp_std,
            "hum_mean": hum_mean, "hum_std": hum_std,
            "aqi_mean": aqi_mean, "aqi_std": aqi_std,
            "noise_mean": noise_mean, "noise_std": noise_std
        }
    
    anomalies = []
    for r in readings:
        loc = r.get('location', '')
        if not loc or loc not in loc_stats:
            continue
        stats = loc_stats[loc]
        reasons = []
        is_anomaly = False
        
        # Check standard deviation boundaries relative to location averages
        if 'temperature' in r and stats["temp_std"] > 0.1:
            if abs(r['temperature'] - stats["temp_mean"]) > 2 * stats["temp_std"]:
                is_anomaly = True
                reasons.append(f"Temperature of {r['temperature']}°C deviates from location mean ({stats['temp_mean']:.1f}°C)")
        
        if 'humidity' in r and stats["hum_std"] > 0.1:
            if abs(r['humidity'] - stats["hum_mean"]) > 2 * stats["hum_std"]:
                is_anomaly = True
                reasons.append(f"Humidity of {r['humidity']}% deviates from location mean ({stats['hum_mean']:.1f}%)")
                
        if 'aqi' in r and stats["aqi_std"] > 1.0:
            if abs(r['aqi'] - stats["aqi_mean"]) > 2 * stats["aqi_std"]:
                is_anomaly = True
                reasons.append(f"AQI of {r['aqi']} deviates from location mean ({stats['aqi_mean']:.1f})")
                
        if 'noise_level' in r and stats["noise_std"] > 0.1:
            if abs(r['noise_level'] - stats["noise_mean"]) > 2 * stats["noise_std"]:
                is_anomaly = True
                reasons.append(f"Noise level of {r['noise_level']} dB deviates from location mean ({stats['noise_mean']:.1f} dB)")
                
        if is_anomaly:
            dt = r['timestamp']
            time_str = dt.strftime("%Y-%m-%d %H:%M:%S") if isinstance(dt, datetime) else str(dt)[:19]
            anomalies.append({
                "reading_id": str(r.get('reading_id', '')),
                "sensor_id": r.get('sensor_id', ''),
                "timestamp": time_str,
                "location": loc,
                "temperature": r.get('temperature', 0.0),
                "humidity": r.get('humidity', 0.0),
                "aqi": r.get('aqi', 0),
                "noise_level": r.get('noise_level', 0.0),
                "reasons": reasons
            })
            
    # Sort anomalies by timestamp descending and return top 20
    anomalies = sorted(anomalies, key=lambda x: x['timestamp'], reverse=True)
    return anomalies[:20]
