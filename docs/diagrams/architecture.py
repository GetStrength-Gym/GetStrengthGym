"""System diagrams for the README, drawn with the official AWS icons.

Regenerate both PNGs from the repo root. Only Docker is needed:

  docker run --rm -v "$PWD/docs/diagrams:/work" -w /work python:3.12-slim sh -c \
    "apt-get update -qq && apt-get install -y -qq --no-install-recommends graphviz fonts-dejavu-core >/dev/null \
     && pip install -q --root-user-action=ignore diagrams==0.25.1 && python architecture.py"

Keep them in line with the ADRs: 007, 009 and 011 for the request path; 008, 010 and 014 for the
deploy pipeline. When a diagram changes, change its alt text in README.md too.
"""
import os

import diagrams
from diagrams import Cluster, Diagram, Edge, Node
from diagrams.aws.network import CloudFront, CloudFrontEdgeLocation
from diagrams.aws.security import ACM, WAF
from diagrams.aws.storage import S3
from diagrams.onprem.ci import GithubActions
from diagrams.onprem.client import Users
from diagrams.onprem.vcs import Github
from diagrams.saas.cdn import Cloudflare

FONT, GREY = "DejaVu Sans", "#555555"
GRAPH = {"bgcolor": "white", "pad": "0.25", "splines": "spline", "nodesep": "0.4", "ranksep": "0.7",
         "fontsize": "20", "fontname": FONT, "labelloc": "t", "dpi": "144", "newrank": "true"}
# The library gives every node one fixed size. These let each node fit its own text instead.
NODE = {"fontname": FONT, "fontsize": "13", "fixedsize": "false", "width": "0", "height": "0", "labelloc": "c"}
BOX = {"fontname": FONT, "fontsize": "13", "margin": "14"}
ICONS = os.path.dirname(os.path.dirname(diagrams.__file__))


# Labels are small HTML tables, so Graphviz leaves room for the text as well as the icon.
def table(*rows, padding=2, attrs=""):
    body = "".join(f"<TR>{row}</TR>" for row in rows)
    return f'<TABLE BORDER="0" CELLBORDER="0" CELLSPACING="0" CELLPADDING="{padding}" {attrs}>{body}</TABLE>'


def cell(content, attrs=""):
    return f"<TD {attrs}>{content}</TD>"


def small(text):
    return f'<FONT POINT-SIZE="11">{text}</FONT>'


def picture(kind, width, height=None, attrs=""):
    path = os.path.join(ICONS, kind._icon_dir, kind._icon)
    return cell(f'<IMG SCALE="TRUE" SRC="{path}"/>', f'{attrs} FIXEDSIZE="TRUE" WIDTH="{width}" HEIGHT="{height or width}"')


def service(kinds, title, *lines, parts=(), width=62, height=62):
    """One or more icons above a title. Parts are (icon, text) pairs, listed under the lines."""
    icons = "".join(picture(kind, width, height, 'PORT="icon"' if kind is kinds[0] else "") for kind in kinds)
    # A fixed width, so a wide line of text below doesn't pull a pair of icons apart.
    fixed = f'FIXEDSIZE="TRUE" WIDTH="{len(kinds) * width}" HEIGHT="{height}"'
    rows = [cell(table(icons, attrs=fixed)), cell(f"<B>{title}</B>"), *(cell(small(line)) for line in lines)]
    if parts:
        rows.append(cell(table(*(picture(kind, 24) + cell(small(text), 'ALIGN="LEFT"') for kind, text in parts))))
    return Node(f"<{table(*rows)}>", shape="plain")


def card(kind, title, *lines):
    """A pull request or a workflow, with what happens in it."""
    rows = [picture(kind, 36) + cell(f"<B>{title}</B>", 'ALIGN="LEFT"')]
    rows += [cell("") + cell(small(line), 'ALIGN="LEFT"') for line in lines]
    return Node(f"<{table(*rows)}>", shape="box", style="rounded,filled", fillcolor="white", color="#AEB6BE",
                margin="0.1,0.08")


def outside(title, *lines):
    """Something outside our accounts: a dashed box."""
    return Node(f"<{table(cell(f'<B>{title}</B>'), *(cell(small(line)) for line in lines))}>", shape="box",
                style="rounded,dashed", color=GREY, margin="0.12,0.06")


def arrow(text="", **attrs):
    label = f"<{table(cell(text), padding=5)}>" if text else ""
    return Edge(label=label, color=GREY, fontname=FONT, fontsize="12", **attrs)


def down(text, **attrs):
    """An arrow to the card below, with its label to the right of the line."""
    label = f"""<{table(cell("", 'WIDTH="190"') + cell(text, 'WIDTH="150" ALIGN="LEFT"'), padding=6)}>"""
    return Edge(label=label, color=GREY, fontname=FONT, fontsize="12", minlen="0", **attrs)


with Diagram("How a visit is served", filename="request-path", show=False, direction="LR",
             graph_attr=GRAPH, node_attr=NODE):
    visitors = service([Users], "Visitors")

    # Top to bottom: DNS, the site, other sites. The invisible box makes the DNS lane two columns
    # wide, like the AWS box; without it Graphviz ignores this order.
    with Cluster("DNS lane", graph_attr={"style": "invis", "label": "", "margin": "0"}):
        with Cluster("GetStrength's Cloudflare account", graph_attr=BOX):
            dns = service([Cloudflare], "Cloudflare DNS", "getstrengthgym.co.nz", "DNS only, no proxy",
                          width=100, height=46)
        mail = outside("Google Workspace", "info@getstrengthgym.co.nz")

    with Cluster("GetStrength's AWS account", graph_attr=BOX):
        cdn = service([CloudFront], "CloudFront", parts=[(WAF, "AWS WAF checks each request"),
                                                         (ACM, "ACM certificate, us-east-1"),
                                                         (CloudFrontEdgeLocation, "viewer-request function")])
        bucket = service([S3], "Private S3 bucket", "the built site", "ap-southeast-2")

    others = outside("Other sites", "Debit Success: link to join", "Instagram: link to message the gym",
                     "Google Maps: embedded map, directions")

    visitors >> arrow("1. DNS lookup", style="dashed", tailport="icon:e", headport="icon:w") >> dns
    visitors >> arrow("2. HTTPS", tailport="icon:e", headport="icon:w") >> cdn
    visitors >> arrow(style="dashed", tailport="icon:e") >> others
    dns >> arrow("mail records", style="dashed", tailport="icon:e") >> mail
    cdn >> arrow("Origin Access Control", tailport="icon:e", headport="icon:w") >> bucket


with Diagram("How a change reaches the site", filename="deploy-pipeline", show=False, direction="LR",
             graph_attr=GRAPH, node_attr=NODE):
    with Cluster("GitHub", graph_attr=BOX):
        pr = card(Github, "Pull request", "A developer pushes a branch.", "Checks runs the tests the change needs.",
                  "Another person approves it.")
        preview = card(GithubActions, "Deploy preview", "Starts by itself when a merge changes the site.",
                       "1. test: the tests the change needs", "2. deploy: build, upload, clear the cache")
        live = card(GithubActions, "Deploy production", "Started by hand, with one commit from main.",
                    "1. verify: its preview deploy passed", "2. test: every test",
                    "3. approval: by someone who didn't start it", "4. deploy: build, upload, clear the cache")

    with Cluster("GetStrength's AWS account", graph_attr=BOX):
        preview_site = service([S3, CloudFront], "Preview site", "preview.getstrengthgym.co.nz", width=52, height=52)
        live_site = service([S3, CloudFront], "Live site", "getstrengthgym.co.nz", width=52, height=52)

    # Drawn from the last step back, because Graphviz stacks linked cards from the bottom up.
    live << down("when we choose", style="dashed") << preview
    preview << down("merge to main") << pr
    preview >> arrow("OIDC role that<BR/>trusts main only", headport="icon:w") >> preview_site
    live >> arrow("OIDC role that<BR/>trusts the production<BR/>environment only", headport="icon:w") >> live_site
