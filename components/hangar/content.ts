// The 3D desk (the home page) reads the same content as the text version at /text (../portfolio/content). This file only
// reshapes it for the task cards.
import { employers, projects as allProjects } from '../portfolio/content';

export type { Project } from '../portfolio/content';
export const projects = allProjects;
/** The projects the monitor names before "And more". */
export const leadProjects = allProjects.slice(0, 3).map(p => p.title);

export type Employer = { company: string; context: string; role: string; period: string; summary: string; details: string[] };
export const work: Employer[] = employers.map(e => ({ company: e.company, context: e.context, ...e.stints[0] }));

/** Rohith's sports writing, the same address the text version links to. The notepad on the desk opens it. */
export const SPORTS_WRITING = 'https://drrhodium.substack.com/';
