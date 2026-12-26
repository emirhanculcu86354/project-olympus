"""iPhone "Olympus Sağlık" kestirmesini üretir: bugünün sağlık örneklerini okuyup olympus://saglik bağlantısını açar.
Kullanım: python3 scripts/kestirme.py cikti.shortcut   (ardından macOS'ta: shortcuts sign --mode anyone)
Bağlantıyı çözen taraf: js/58-ios-ozellikler.js → O2.healthParse"""
import plistlib, sys, uuid

actions = []

def add(kind, params, name=None):
    uid = str(uuid.uuid4()).upper()
    actions.append({"WFWorkflowActionIdentifier": "is.workflow.actions." + kind, "WFWorkflowActionParameters": {**params, "UUID": uid}})
    return {"Type": "ActionOutput", "OutputUUID": uid, "OutputName": name or kind}

def token(var):
    return {"Value": var, "WFSerializationType": "WFTextTokenAttachment"}

def text(parts):
    """parts: düz metin ya da değişken"""
    out, ranges = "", {}
    for p in parts:
        if isinstance(p, str):
            out += p
        else:
            ranges["{%d, 1}" % len(out)] = p
            out += "\ufffc"
    return {"Value": {"string": out, "attachmentsByRange": ranges}, "WFSerializationType": "WFTextTokenString"}

def find(kind, last_day=False):
    def row(prop, op, values):
        return {"Bounded": True, "Operator": op, "Property": prop, "Removable": False, "Values": values}
    date = row("Start Date", 1001, {"Number": "1", "Unit": 16}) if last_day else row("Start Date", 1002, {"Number": "7", "Unit": 16})
    kindrow = row("Type", 4, {"Enumeration": {"Value": kind, "WFSerializationType": "WFStringSubstitutableState"}})
    return add("filter.health.quantity", {"WFContentItemFilter": {"Value": {
        "WFActionParameterFilterPrefix": 1, "WFContentPredicateBoundedDate": False,
        "WFActionParameterFilterTemplates": [kindrow, date]}, "WFSerializationType": "WFContentPredicateTableTemplate"}}, "Health Samples")

def detail(samples, prop):
    return add("properties.health.quantity", {"WFContentItemPropertyName": prop, "WFInput": token(samples)}, prop)

parts = []
def section(name, var):
    parts.extend(["##" + name + "\n", var, "\n"])

for name, kind, source in [("adim", "Steps", True), ("kalori", "Active Calories", True), ("nabiz", "Resting Heart Rate", False), ("kilo", "Weight", False)]:
    s = find(kind)
    section(name, detail(s, "Value"))
    if source:
        section(name + "-kaynak", detail(s, "Source"))
sleep = find("Sleep", last_day=True)
section("uyku", detail(sleep, "Duration"))
section("uyku-tur", detail(sleep, "Value"))
section("uyku-kaynak", detail(sleep, "Source"))

payload = add("gettext", {"WFTextActionText": text(parts)}, "Text")
encoded = add("urlencode", {"WFEncodeMode": "Encode", "WFInput": text([payload])}, "URL Encoded Text")
add("openurl", {"WFInput": text(["olympus://saglik?d=", encoded])}, "URL")

plist = {
    "WFWorkflowActions": actions, "WFWorkflowName": "Olympus Sağlık",
    "WFWorkflowClientVersion": "2700.0.4", "WFWorkflowMinimumClientVersion": 900, "WFWorkflowMinimumClientVersionString": "900",
    "WFWorkflowHasOutputFallback": False, "WFWorkflowHasShortcutInputVariables": False,
    "WFWorkflowIcon": {"WFWorkflowIconGlyphNumber": 61440, "WFWorkflowIconStartColor": 431817727},
    "WFWorkflowImportQuestions": [], "WFWorkflowInputContentItemClasses": [], "WFWorkflowOutputContentItemClasses": [], "WFWorkflowTypes": [],
}
with open(sys.argv[1], "wb") as f:
    plistlib.dump(plist, f, fmt=plistlib.FMT_BINARY)
print(len(actions), "eylem")
