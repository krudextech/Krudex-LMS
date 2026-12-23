# Loaded before a learner's Python. Mirrors harness.js: same node classes, same list and tree notation.
import json as _json
import traceback as _traceback
from collections import deque as _deque

_MAX_NODES = 20000


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def _to_list(values):
    head = tail = ListNode()
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return head.next


def _from_list(node):
    out = []
    while node:
        out.append(node.val)
        if len(out) > _MAX_NODES:
            raise ValueError("The returned list never ends. Check for a cycle.")
        node = node.next
    return out


def _to_tree(values):
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue = _deque([root])
    i = 1
    while queue and i < len(values):
        node = queue.popleft()
        for side in ("left", "right"):
            if i >= len(values):
                break
            v = values[i]
            i += 1
            if v is not None:
                child = TreeNode(v)
                setattr(node, side, child)
                queue.append(child)
    return root


def _from_tree(root):
    out = []
    queue = _deque([root])
    while queue:
        node = queue.popleft()
        out.append(node.val if node else None)
        if node:
            queue.append(node.left)
            queue.append(node.right)
        if len(out) > _MAX_NODES:
            raise ValueError("The returned tree never ends. Check for a cycle.")
    while out and out[-1] is None:
        out.pop()
    return out


_ENCODE = {"json": lambda v: v, "list": _to_list, "tree": _to_tree}
_DECODE = {"json": lambda v: v, "list": _from_list, "tree": _from_tree}


def _explain(err):
    """The error with the learner's own line number, without the frames of this file."""
    if isinstance(err, SyntaxError):
        where = f" (line {err.lineno})" if err.lineno else ""
        return f"{type(err).__name__}: {err.msg}{where}"
    lines = [f.lineno for f in _traceback.extract_tb(err.__traceback__) if f.filename == "solution.py"]
    where = f" (line {lines[-1]})" if lines else ""
    return f"{type(err).__name__}: {err}{where}"


def _krudex_load(code, entry):
    """Returns (function, error message)."""
    space = {"__name__": "solution", "ListNode": ListNode, "TreeNode": TreeNode}
    try:
        exec(compile(code, "solution.py", "exec"), space)
    except BaseException as err:  # the learner's code may raise anything, SystemExit included
        return None, _explain(err)
    fn = space.get(entry)
    if not callable(fn):
        return None, f"Define a function named {entry}."
    return fn, None


def _krudex_call(fn, args_json, types_json, return_type):
    """Runs one test. Returns JSON: {"value": ...} or {"error": "..."}."""
    try:
        types = _json.loads(types_json)
        args = [_ENCODE[types[i] if i < len(types) else "json"](a) for i, a in enumerate(_json.loads(args_json))]
        raw = fn(*args)
        try:
            return _json.dumps({"value": _DECODE[return_type](raw)}, allow_nan=False)
        except TypeError:
            return _json.dumps({"error": f"Your function returned a {type(raw).__name__}, which can't be compared. Return a list, number, string or boolean."})
    except BaseException as err:
        return _json.dumps({"error": _explain(err)})
