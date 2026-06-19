import os
from PIL import Image

for f in os.listdir("public/avatars"):
    if f.startswith("indian_") and f.endswith(".png"):
        path = os.path.join("public/avatars", f)
        img = Image.open(path).convert("RGBA")
        data = img.getdata()
        new_data = []
        for item in data:
            r, g, b, a = item
            if r > 190 and g > 190 and b > 190 and abs(r-g)<15 and abs(g-b)<15:
                new_data.append((255, 255, 255, 0))
            else:
                new_data.append(item)
        img.putdata(new_data)
        img.save(path, "PNG")
        print("Processed", f)
