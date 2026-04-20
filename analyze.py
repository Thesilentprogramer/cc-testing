import sys
import csv
import json
import statistics

def analyze(file_path):
    try:
        with open(file_path, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            fieldnames = reader.fieldnames if reader.fieldnames else []
            data = list(reader)
            
            # Simple column analysis
            columns = {col: [] for col in fieldnames}
            for row in data:
                for col in fieldnames:
                    val = row.get(col)
                    if val != '' and val is not None:
                        columns[col].append(val)
            
            analysis = {}
            for col, values in columns.items():
                if not values:
                    analysis[col] = {"type": "empty"}
                    continue
                
                # Check if numeric
                try:
                    num_values = [float(v) for v in values]
                    analysis[col] = {
                        "type": "numeric",
                        "count": len(num_values),
                        "min": min(num_values),
                        "max": max(num_values),
                        "mean": statistics.mean(num_values),
                        "median": statistics.median(num_values),
                        "unique": len(set(values))
                    }
                except ValueError:
                    # Categorical / String
                    unique_vals = list(set(values))
                    analysis[col] = {
                        "type": "categorical",
                        "count": len(values),
                        "unique": len(unique_vals),
                        "sample": unique_vals[:5]
                    }

            return {
                "success": True,
                "rows": len(data),
                "columns": fieldnames,
                "analysis": analysis,
                "preview": data[:5],
                "data": data
            }

    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"success": False, "error": "No file path provided"}))
        sys.exit(1)
        
    result = analyze(sys.argv[1])
    print(json.dumps(result))
