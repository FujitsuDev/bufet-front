"""Generate a compact Markdown index from the adjacent OpenAPI JSON file."""

import json
from pathlib import Path


HTTP_METHODS = ("get", "post", "put", "patch", "delete", "head", "options", "trace")
CONSTRAINTS = {
    "minimum": "min", "maximum": "max", "minLength": "minLength",
    "maxLength": "maxLength", "minItems": "minItems", "maxItems": "maxItems",
    "pattern": "pattern", "default": "default",
}


def json_value(value):
    return json.dumps(value, ensure_ascii=False)


def fields(properties, required):
    return ", ".join(
        f"{name}{'' if name in required else '?'}: {schema_type(schema)}"
        for name, schema in properties.items()
    )


def schema_type(schema):
    if "$ref" in schema:
        ref = schema["$ref"]
        return ref.removeprefix("#/components/schemas/")

    kind = schema.get("type")
    if "enum" in schema:
        value = " | ".join(map(json_value, schema["enum"]))
    elif "const" in schema:
        value = json_value(schema["const"])
    elif kind == "array":
        value = f"array<{schema_type(schema.get('items', {}))}>"
    elif "properties" in schema:
        value = "{" + fields(schema["properties"], schema.get("required", [])) + "}"
    elif isinstance(kind, list):
        value = " | ".join(kind)
    else:
        value = kind or "any"

    for key, separator in (("allOf", " & "), ("oneOf", " XOR "), ("anyOf", " | ")):
        if key in schema:
            variants = separator.join(map(schema_type, schema[key]))
            value = variants if value == "any" else f"{value} & ({variants})"

    details = [
        f"{label}={json_value(schema[key])}"
        for key, label in CONSTRAINTS.items() if key in schema
    ]
    if "format" in schema:
        details.insert(0, schema["format"])
    if details:
        value += f" ({', '.join(details)})"
    if schema.get("nullable"):
        value += " | null"
    return value


def resolve(spec, node):
    if "$ref" not in node:
        return node
    ref = node["$ref"]
    if not ref.startswith("#/"):
        raise ValueError(f"Expected a local OpenAPI reference, got {ref}")
    target = spec
    for part in ref[2:].split("/"):
        target = target[part.replace("~1", "/").replace("~0", "~")]
    return resolve(spec, target)


def media_types(content):
    return ", ".join(
        f"`{media}` → `{schema_type(value['schema'])}`"
        if "schema" in value else f"`{media}` (схема не указана)"
        for media, value in content.items()
    )


def security_label(requirements):
    alternatives = []
    for option in requirements:
        schemes = [
            f"`{name}` ({', '.join(scopes)})" if scopes else f"`{name}`"
            for name, scopes in option.items()
        ]
        alternatives.append(" + ".join(schemes) or "без авторизации")
    return " или ".join(alternatives) or "без авторизации"


def describe_operation(spec, path, method, operation, path_parameters):
    name = f"`{method.upper()} {path}`"
    if operation.get("summary"):
        name += f" — {' '.join(operation['summary'].split())}"
    if operation.get("operationId"):
        name += f" (`{operation['operationId']}`)"

    details = []
    parameters = {}
    for entry in path_parameters + operation.get("parameters", []):
        parameter = resolve(spec, entry)
        parameters[parameter["in"], parameter["name"]] = parameter
    if parameters:
        items = []
        for (location, parameter_name), parameter in parameters.items():
            marker = "" if parameter.get("required") else "?"
            contract = schema_type(parameter["schema"]) if "schema" in parameter else ""
            rendered = f"`{contract}`" if contract else media_types(parameter.get("content", {}))
            items.append(f"`{location} {parameter_name}{marker}` → {rendered or 'схема не указана'}")
        details.append("Параметры — " + ", ".join(items))

    if "requestBody" in operation:
        body = resolve(spec, operation["requestBody"])
        required = "обязательное" if body.get("required") else "необязательное"
        details.append(f"Тело ({required}) — {media_types(body.get('content', {})) or 'схема не указана'}")

    responses = []
    for status, entry in sorted(operation.get("responses", {}).items()):
        response = resolve(spec, entry)
        content = media_types(response.get("content", {}))
        responses.append(f"`{status}` {content or 'без описанного тела'}")
    if responses:
        details.append("Ответ — " + ", ".join(responses))
    if "security" in operation:
        details.append("Авторизация — " + security_label(operation["security"]))
    return "- " + " · ".join([name, *details])


def render(spec):
    info = spec["info"]
    lines = [
        f"# {info['title']} {info.get('version', '')}".rstrip(),
        "",
        "Сводка сгенерирована из [api.json](api.json). Порядок работы описан в [api-map-guide.md](api-map-guide.md).",
        "",
        "Знак `?` отмечает параметры и поля, которые спецификация не объявляет обязательными.",
        "Имена схем совпадают с ключами в `components.schemas`.",
    ]
    if spec.get("servers"):
        servers = ", ".join(f"`{server['url']}`" for server in spec["servers"])
        lines += ["", f"Серверы из спецификации — {servers}."]
    if "security" in spec:
        lines += ["", f"Авторизация по умолчанию в спецификации — {security_label(spec['security'])}."]

    groups = {}
    for path, entry in sorted(spec["paths"].items()):
        route = resolve(spec, entry)
        for method in HTTP_METHODS:
            if method in route:
                operation = route[method]
                group = (operation.get("tags") or ["Без тега"])[0]
                groups.setdefault(group, []).append(
                    describe_operation(spec, path, method, operation, route.get("parameters", []))
                )
    for group, operations in sorted(groups.items()):
        lines += ["", f"## {group}", "", *operations]

    lines += ["", "## Схемы", ""]
    for name, schema in sorted(spec.get("components", {}).get("schemas", {}).items()):
        lines.append(f"- `{name}` — `{schema_type(schema)}`")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    directory = Path(__file__).resolve().parent
    spec = json.loads((directory / "api.json").read_text(encoding="utf-8-sig"))
    (directory / "api-map.md").write_text(render(spec), encoding="utf-8", newline="\n")
