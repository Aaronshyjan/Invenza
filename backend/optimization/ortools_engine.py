def optimize_with_ortools(risk, unit_cost=0, moq=1, capacity=None):
    try:
        from ortools.linear_solver import pywraplp
    except ImportError:
        from backend.optimization.engine import optimize
        return optimize(risk,unit_cost,moq,capacity) | {'solver':'fallback'}
    solver=pywraplp.Solver.CreateSolver('SCIP')
    if not solver: raise RuntimeError('OR-Tools SCIP solver unavailable')
    batch=max(1,int(moq)); max_qty=capacity if capacity is not None else max(100000,int(risk['reorder_point']*4))
    batches=solver.IntVar(0,max_qty//batch,'order_batches'); qty=solver.IntVar(0,max_qty,'replenishment_quantity')
    solver.Add(qty == batches * batch); solver.Add(qty >= max(0,risk['reorder_point']-risk['current_inventory'])); solver.Minimize(qty * float(unit_cost))
    if solver.Solve()!=pywraplp.Solver.OPTIMAL: raise RuntimeError('No feasible optimization solution')
    value=int(qty.solution_value()); return {'recommended_quantity':value,'estimated_cost':round(value*unit_cost,2),'solver':'ortools','deterministic':True}
