from pathlib import Path
from PIL import Image, ImageDraw

asset_dir = Path(__file__).parent / "assets"

def extract(source, target, points):
    with Image.open(asset_dir / (source + ".jpg")) as original:
        left = min(x for x,y in points)
        top = min(y for x,y in points)
        right = max(x for x,y in points) + 1
        bottom = max(y for x,y in points) + 1
        cutout = original.crop((left, top, right, bottom)).convert("RGBA")
    width, height = cutout.size
    mask = Image.new("L", (width * 3, height * 3))
    ImageDraw.Draw(mask).polygon([((x-left)*3,(y-top)*3) for x,y in points], fill=255)
    cutout.putalpha(mask.resize((width,height), Image.Resampling.LANCZOS))
    cutout.save(asset_dir / (target + ".png"), optimize=True)

extract("gates", "item-reader", [(780,580),(851,583),(847,712),(834,721),(836,790),(828,804),(793,806),(781,800),(783,714),(766,709)])
extract("desk-angle", "item-notice", [(733,328),(1004,357),(991,568),(725,556)])
extract("desk-angle", "item-desk", [(105,686),(459,690),(452,994),(111,1015)])
extract("entrance", "item-curtain", [(307,484),(389,497),(516,490),(648,505),(684,492),(804,504),(922,515),(1014,513),(1104,509),(1074,1434),(1045,1465),(947,1476),(804,1478),(735,1498),(643,1492),(628,1478),(504,1477),(406,1491),(308,1505)])
extract("gates", "item-cabinet", [(1015,336),(1125,334),(1128,408),(1121,412),(1120,443),(1114,456),(1049,456),(1049,378),(1042,370),(1015,370)])
