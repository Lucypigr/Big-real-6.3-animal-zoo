"""Retarget grounded clips to the species stride and tuck talons beneath the tail in flight.
All lengths here are in unscaled avian armature coordinates. Forward is -Y.
"""
from math import sin, cos, pi, sqrt
from mathutils import Vector, Quaternion


def plant(scene, rig, reel, profile):
    stride = profile['stride'] / rig.scale.x
    load = profile.get('build', 1)
    bones = rig.pose.bones
    rig.animation_data.action = reel
    keys = {}
    def record(j, path, t, value):
        name = j.path_from_id(path)
        rows = keys.setdefault(name, {})
        if path == 'rotation_quaternion' and t-1 in rows and value.dot(rows[t-1]) < 0:
            value.negate()
        rows[t] = value.copy()

    # Evaluate all unmodified frames before editing any curve. Keep the
    # imported hip rotation, upper legs and folded wing motion.
    for t in (*range(29), *range(30,41)):
        scene.frame_set(t)
        walking = t >= 30
        cycle = (t-30)/10 if walking else t/28
        shift = .034*sin(2*pi*cycle) if walking else .021*sin(2*pi*cycle)
        drop = .039+.018*cos(4*pi*cycle) if walking else .022*(1-cos(2*pi*cycle))
        delta = Vector((shift, -.017*drop, -drop*load))
        hip = bones['hips']
        axes = hip.matrix.to_3x3() @ hip.matrix_basis.to_3x3().inverted()
        record(hip, 'location', t, hip.location + axes.inverted() @ delta)
        for side, sign in [('L',1),('R',-1)]:
            shin, ankle, foot, toes = [bones[n+'_'+side] for n in ('LowerLeg','AnkleLeg','Foot','Toes')]
            f = (cycle + (0 if sign == 1 else .5)) % 1
            swing = max(0., 2*f-1) if walking else 0.
            # During support, relative displacement cancels forward motion.
            # Cubic swing matches the endpoint velocities of the stance.
            offset = (f-.25-swing*swing*(3-2*swing))*stride if walking else 0
            lift = .094*sin(pi*swing)**2
            target = Vector((sign*(.094+.014*lift), .063+offset, .029+lift))
            start = shin.head+delta
            line = target-start
            d = line.length
            a, b = shin.length, ankle.length
            assert abs(a-b)<d<a+b, (profile['asset'],t,side,d,a+b)
            axis = line.normalized()
            pole = Vector((sign*.07,1,0))
            pole = (pole-axis*axis.dot(pole)).normalized()
            along = (a*a+d*d-b*b)/(2*d)
            hock = start+axis*along+pole*sqrt(max(0,a*a-along*along))
            # Resolve desired rotations into local pose space, preserving roll.
            parent = shin.parent.matrix.to_quaternion()
            for joint, vector in [(shin,hock-start),(ankle,target-hock),(foot,None),(toes,None)]:
                rest = joint.bone.matrix_local.to_quaternion()
                parent_rest = joint.parent.bone.matrix_local.to_quaternion()
                if vector is not None:
                    rot = (joint.bone.tail_local-joint.bone.head_local).rotation_difference(vector)
                else:
                    rot = Quaternion((1,0,0), (.36 if joint==toes else .16)*sin(2*pi*swing))
                desired = rot @ rest
                local = (parent @ parent_rest.inverted() @ rest).inverted() @ desired
                record(joint, 'rotation_quaternion', t, local)
                parent = desired
    # Keep the source hock path. Fold the tarsus aft, then flex the
    # digits back under the pad. Release before the landing flare.
    for t in range(54,125):
        scene.frame_set(t)
        blend = min(1, (t-54)/18, (124-t)/15)
        blend = blend*blend*(3-2*blend)
        for side in 'LR':
            for name, angle in [('AnkleLeg',.56), ('Foot',.55), ('Toes',-.92)]:
                joint = bones[name+'_'+side]
                basis = joint.matrix.to_quaternion()
                axis = basis.inverted() @ Vector((1,0,0))
                record(joint, 'rotation_quaternion', t,
                       joint.rotation_quaternion @ Quaternion(axis, angle*blend))
    for name, rows in keys.items():
        for i in range(len(next(iter(rows.values())))):
            curve = reel.fcurves.find(name, index=i)
            assert curve, name
            for t, value in rows.items():
                curve.keyframe_points.insert(t, value[i], options={'REPLACE'}).interpolation='LINEAR'
            curve.update()
    # Check final FK, including both endpoints and all scale factors.
    worst = 0
    for t in (*range(29), *range(30,41)):
        scene.frame_set(t)
        for side in 'LR':
            f = ((t-30)/10+(0 if side=='L' else .5)) % 1
            if t>=30 and f>.50001: continue
            pos = bones['Foot_'+side].head
            y = .063+((f-.25)*stride if t>=30 else 0)
            worst = max(worst, abs(pos.z-.029), abs(pos.y-y))
    print('PERCH',profile['asset'],worst*rig.scale.x)
    assert worst*rig.scale.x < .001
